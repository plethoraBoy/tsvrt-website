"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronDown, Copy, Play, RefreshCw, Server, Square, Terminal } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/PageStates";
import {
  buildRequestUrl,
  endpointsFromSpec,
  FALLBACK_ENDPOINTS,
  type ApiEndpoint,
} from "@/lib/apiCatalog";
import {
  collectApiSamples,
  sampleParameterValues,
  sampleRequestBody,
  sampleRequestHeaders,
  type ApiSamples,
} from "@/lib/apiSamples";

interface BackendStatus {
  running: boolean;
  url: string;
  latencyMs: number | null;
  managed: { pid: number; startedAt: string; command: string } | null;
  logFilePath: string;
  startCommand: string;
  controlEnabled: boolean;
  error?: string;
}

interface ControlResult {
  success: boolean;
  message: string;
  status: string;
}

interface CallResult {
  ok: boolean;
  status: number;
  ms: number;
  preview: string;
  at: string;
  skipped?: boolean;
}

interface RunProgress {
  current: number;
  total: number;
}

const methodTone: Record<ApiEndpoint["method"], string> = {
  GET: "status-success",
  POST: "status-info",
  PUT: "status-warning",
  PATCH: "status-warning",
  DELETE: "status-danger",
};

function runPriority(endpoint: ApiEndpoint): number {
  if (endpoint.id === "POST /api/auth/login") return -1;
  if (endpoint.id === "POST /api/auth/logout") return 3;
  if (endpoint.safe) return 0;
  return endpoint.method === "DELETE" ? 2 : 1;
}

export default function BackendPage() {
  const t = useTranslations("adminBackend");
  const queryClient = useQueryClient();
  const [busyAction, setBusyAction] = useState<"start" | "stop" | "">("");
  const [group, setGroup] = useState("all");
  const [search, setSearch] = useState("");
  const [values, setValues] = useState<Record<string, Record<string, string>>>({});
  const [bodies, setBodies] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState("");
  const [results, setResults] = useState<Record<string, CallResult>>({});
  const [progress, setProgress] = useState<RunProgress | null>(null);
  const [notice, setNotice] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const refreshTokenRef = useRef<string | undefined>(undefined);

  const statusQuery = useQuery({
    queryKey: ["dev", "backend", "status"],
    queryFn: async (): Promise<BackendStatus> => {
      const response = await fetch("/api/dev/backend/status", { cache: "no-store" });
      const data = (await response.json()) as BackendStatus & { error?: string };
      if (!response.ok) throw new Error(data.error ?? t("server.loadError"));
      return data;
    },
    refetchInterval: 5000,
    retry: false,
  });

  const specQuery = useQuery({
    queryKey: ["dev", "backend", "spec"],
    queryFn: async (): Promise<ApiEndpoint[]> => {
      const response = await fetch("/api/dev/backend/spec", { cache: "no-store" });
      const data = (await response.json()) as { paths?: Record<string, unknown>; error?: string };
      if (!response.ok) throw new Error(data.error ?? t("apis.loadError"));
      return endpointsFromSpec({ paths: data.paths ?? {} });
    },
    retry: false,
  });

  const samplesQuery = useQuery({
    queryKey: ["dev", "backend", "samples"],
    queryFn: collectApiSamples,
    retry: false,
  });
  const samples = useMemo(() => samplesQuery.data ?? {}, [samplesQuery.data]);

  const status = statusQuery.data ?? null;
  const statusError = statusQuery.error instanceof Error ? statusQuery.error.message : "";
  const endpoints = specQuery.data ?? FALLBACK_ENDPOINTS;
  const specLoading = specQuery.isPending;
  const specError = specQuery.error instanceof Error ? t("apis.fallback", { error: specQuery.error.message }) : "";

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => {
      setNotice("");
      setCopiedId("");
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const skipCall = useCallback(
    (endpoint: ApiEndpoint, preview: string): CallResult => {
      const skipped: CallResult = {
        ok: false,
        status: 0,
        ms: 0,
        preview,
        at: new Date().toLocaleTimeString(),
        skipped: true,
      };
      setResults((current) => ({ ...current, [endpoint.id]: skipped }));
      return skipped;
    },
    [],
  );

  const runEndpoint = useCallback(
    async (endpoint: ApiEndpoint, sampleOverride: ApiSamples = samples): Promise<CallResult> => {
      const token = localStorage.getItem("accessToken");
      const effectiveSamples: ApiSamples = {
        ...sampleOverride,
        refreshToken: refreshTokenRef.current ?? sampleOverride.refreshToken,
      };
      const resolvedValues = {
        ...sampleParameterValues(endpoint, effectiveSamples),
        ...(values[endpoint.id] ?? {}),
      };
      const missingPaths = endpoint.parameters
        .filter((parameter) => parameter.location === "path")
        .filter((parameter) => !resolvedValues[parameter.name]?.trim())
        .map((parameter) => parameter.name);
      const started = performance.now();

      if (missingPaths.length > 0) {
        return skipCall(endpoint, t("apis.noSample", { name: missingPaths.join(", ") }));
      }

      const sampleBody = sampleRequestBody(endpoint, effectiveSamples);
      if (sampleBody === undefined) {
        return skipCall(endpoint, t("apis.noSampleBody"));
      }

      const url = buildRequestUrl(endpoint, resolvedValues);
      const headers: Record<string, string> = {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...sampleRequestHeaders(endpoint, effectiveSamples),
      };
      const init: RequestInit = { method: endpoint.method, headers };
      const body = bodies[endpoint.id] ?? sampleBody;
      if (body) {
        headers["Content-Type"] = "application/json";
        init.body = body;
      }

      let result: CallResult;
      try {
        const response = await fetch(url, init);
        const text = await response.text();
        let parsed: unknown;
        let preview = text;
        try {
          parsed = JSON.parse(text);
          preview = JSON.stringify(parsed, null, 2);
        } catch {
          // Keep plain-text responses as-is.
        }
        if (
          response.ok &&
          (endpoint.id === "POST /api/auth/login" || endpoint.id === "POST /api/auth/refresh") &&
          parsed &&
          typeof parsed === "object" &&
          typeof (parsed as Record<string, unknown>).refreshToken === "string"
        ) {
          refreshTokenRef.current = (parsed as Record<string, string>).refreshToken;
        }
        if (preview.length > 2000) preview = `${preview.slice(0, 2000)}\n…`;
        result = {
          ok: response.ok,
          status: response.status,
          ms: Math.round(performance.now() - started),
          preview,
          at: new Date().toLocaleTimeString(),
        };
      } catch (error) {
        result = {
          ok: false,
          status: 0,
          ms: Math.round(performance.now() - started),
          preview: error instanceof Error ? error.message : t("apis.requestFailed"),
          at: new Date().toLocaleTimeString(),
        };
      }
      setResults((current) => ({ ...current, [endpoint.id]: result }));
      return result;
    },
    [bodies, samples, skipCall, t, values],
  );

  const runAll = async (includeWrites: boolean) => {
    if (!statusQuery.data?.running) {
      setNotice(t("apis.backendOffline"));
      return;
    }
    const skippedDeletes = includeWrites ? endpoints.filter((endpoint) => endpoint.method === "DELETE") : [];
    const targets = (includeWrites
      ? endpoints.filter((endpoint) => endpoint.method !== "DELETE")
      : endpoints.filter((endpoint) => endpoint.safe))
      .slice()
      .sort((a, b) => runPriority(a) - runPriority(b));
    if (!targets.length && !skippedDeletes.length) return;
    if (includeWrites && !window.confirm(t("apis.confirm", { count: targets.length }))) return;

    for (const endpoint of skippedDeletes) {
      skipCall(endpoint, t("apis.skippedDestructive"));
    }

    let activeSamples = samples;
    try {
      activeSamples = await queryClient.fetchQuery({
        queryKey: ["dev", "backend", "samples"],
        queryFn: collectApiSamples,
        staleTime: 0,
      });
    } catch {
      // Keep the last known samples if live discovery fails.
    }

    setProgress({ current: 0, total: targets.length });
    for (let index = 0; index < targets.length; index += 1) {
      setProgress({ current: index + 1, total: targets.length });
      await runEndpoint(targets[index], activeSamples);
    }
    setProgress(null);
    setNotice(t("apis.done", { count: targets.length }));
    await queryClient.invalidateQueries({ queryKey: ["dev", "backend", "samples"] });
  };

  const controlServer = async (action: "start" | "stop") => {
    setBusyAction(action);
    try {
      const response = await fetch(`/api/dev/backend/${action}`, { method: "POST" });
      const data = (await response.json()) as ControlResult;
      setNotice(data.message);
      await queryClient.invalidateQueries({ queryKey: ["dev", "backend", "status"] });
      if (action === "start") {
        await queryClient.invalidateQueries({ queryKey: ["dev", "backend", "spec"] });
        await queryClient.invalidateQueries({ queryKey: ["dev", "backend", "samples"] });
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("server.actionError"));
    } finally {
      setBusyAction("");
    }
  };

  const groups = useMemo(
    () => [...new Set(endpoints.map((endpoint) => endpoint.group))].sort((a, b) => a.localeCompare(b)),
    [endpoints],
  );
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return endpoints.filter((endpoint) => {
      const inGroup = group === "all" || endpoint.group === group;
      const inSearch = !query || `${endpoint.method} ${endpoint.path} ${endpoint.summary}`.toLowerCase().includes(query);
      return inGroup && inSearch;
    });
  }, [endpoints, group, search]);

  const setValue = (endpointId: string, name: string, value: string) => {
    setValues((current) => ({ ...current, [endpointId]: { ...(current[endpointId] ?? {}), [name]: value } }));
  };

  const copyResponse = async (endpointId: string) => {
    try {
      await navigator.clipboard.writeText(results[endpointId]?.preview ?? "");
      setCopiedId(endpointId);
      setNotice(t("apis.copied"));
    } catch {
      setNotice(t("apis.copyFailed"));
    }
  };

  return (
    <div className="mx-auto w-full max-w-[var(--layout-content-max-width)] space-y-5">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("title")}</h1>
          <p className="muted text-sm">{t("subtitle")}</p>
        </div>
      </div>

      {notice ? <p className="status-badge status-success">{notice}</p> : null}

      <section className="panel">
        <div className="panel-header">
          <h2 className="section-title flex items-center gap-2">
            <Server size={16} aria-hidden /> {t("server.title")}
          </h2>
          {status ? (
            <span className={`status-badge ${status.running ? "status-success" : ""}`}>
              {status.running ? t("server.running") : t("server.stopped")}
            </span>
          ) : null}
        </div>
        <div className="panel-body space-y-3">
          {statusError ? <ErrorState label={statusError} /> : null}
          {!status && !statusError ? <LoadingState label={t("server.loading")} /> : null}
          {status ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <span className="field-label">{t("server.url")}</span>
                  <p className="text-sm font-medium">{status.url}</p>
                </div>
                <div>
                  <span className="field-label">{t("server.latency")}</span>
                  <p className="text-sm font-medium tabular-nums">
                    {status.latencyMs === null ? "—" : `${status.latencyMs} ms`}
                  </p>
                </div>
                <div>
                  <span className="field-label">{t("server.pid")}</span>
                  <p className="text-sm font-medium tabular-nums">{status.managed?.pid ?? "—"}</p>
                </div>
                <div>
                  <span className="field-label">{t("server.environment")}</span>
                  <p className="text-sm font-medium">{status.controlEnabled ? "development" : "production"}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {status.controlEnabled ? (
                  <>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => void controlServer("start")}
                      disabled={busyAction !== "" || status.running}
                    >
                      <Play size={16} aria-hidden /> {t("server.start")}
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => void controlServer("stop")}
                      disabled={busyAction !== "" || !status.managed}
                    >
                      <Square size={16} aria-hidden /> {t("server.stop")}
                    </button>
                  </>
                ) : (
                  <p className="muted text-sm">{t("server.disabled")}</p>
                )}
                <button type="button" className="btn-ghost" onClick={() => void statusQuery.refetch()}>
                  <RefreshCw size={16} aria-hidden /> {t("server.refresh")}
                </button>
              </div>

              <div className="space-y-1 text-xs">
                <p className="muted">
                  <Terminal size={13} className="mr-1 inline" aria-hidden />
                  {t("server.command")}: <code>{status.startCommand}</code>
                </p>
                <p className="muted">
                  {t("server.log")}: <code>{status.logFilePath}</code>
                </p>
              </div>
            </>
          ) : null}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="section-title flex items-center gap-2">
            <Terminal size={16} aria-hidden /> {t("apis.title")}
          </h2>
          <span className="text-xs text-muted tabular-nums">
            {t("apis.count", { count: endpoints.length })}
          </span>
        </div>
        <div className="panel-body space-y-3">
          {specLoading ? <LoadingState label={t("apis.loading")} /> : null}
          {specError ? <p className="muted text-xs">{specError}</p> : null}
          {!specLoading && endpoints.length === 0 ? <EmptyState label={t("apis.empty")} /> : null}

          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-48 flex-1">
              <span className="field-label">{t("apis.search")}</span>
              <input
                className="control-input w-full min-w-0 w-full min-w-0"
                value={search}
                placeholder={t("apis.searchPlaceholder")}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <label className="min-w-40">
              <span className="field-label">{t("apis.group")}</span>
              <select className="control-input w-full min-w-0 w-full min-w-0" value={group} onChange={(event) => setGroup(event.target.value)}>
                <option value="all">{t("apis.allGroups")}</option>
                {groups.map((entry) => (
                  <option key={entry} value={entry}>
                    {entry}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn-primary"
              onClick={() => void runAll(false)}
              disabled={progress !== null || filtered.length === 0}
            >
              <Play size={16} aria-hidden /> {t("apis.runReadAll")}
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={() => void runAll(true)}
              disabled={progress !== null || endpoints.length === 0}
            >
              <Play size={16} aria-hidden /> {t("apis.runAll")}
            </button>
          </div>

          {progress ? (
            <p className="text-sm font-medium text-primary" role="status">
              {t("apis.running", { current: progress.current, total: progress.total })}
            </p>
          ) : null}

          {filtered.length > 0 ? (
            <div className="table-wrap" role="region" aria-label={t("apis.title")} tabIndex={0}>
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("apis.endpoint")}</th>
                    <th>{t("apis.result")}</th>
                    <th>{t("apis.time")}</th>
                    <th>{t("apis.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((endpoint) => {
                    const result = results[endpoint.id];
                    const expanded = expandedId === endpoint.id;
                    const params = {
                      ...sampleParameterValues(endpoint, samples),
                      ...(values[endpoint.id] ?? {}),
                    };
                    return (
                      <FragmentRow
                        key={endpoint.id}
                        endpoint={endpoint}
                        expanded={expanded}
                        params={params}
                        body={bodies[endpoint.id] ?? sampleRequestBody(endpoint, samples) ?? ""}
                        result={result}
                        copied={copiedId === endpoint.id}
                        labels={{
                          run: t("apis.run"),
                          skipped: t("apis.skipped"),
                          params: t("apis.params"),
                          body: t("apis.body"),
                          copy: t("apis.copy"),
                        }}
                        onToggle={() => setExpandedId(expanded ? "" : endpoint.id)}
                        onParamChange={(name, value) => setValue(endpoint.id, name, value)}
                        onBodyChange={(value) => setBodies((current) => ({ ...current, [endpoint.id]: value }))}
                        onRun={() => void runEndpoint(endpoint)}
                        onCopy={() => void copyResponse(endpoint.id)}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}

interface FragmentRowProps {
  endpoint: ApiEndpoint;
  expanded: boolean;
  params: Record<string, string>;
  body: string;
  result?: CallResult;
  copied: boolean;
  labels: { run: string; skipped: string; params: string; body: string; copy: string };
  onToggle: () => void;
  onParamChange: (name: string, value: string) => void;
  onBodyChange: (value: string) => void;
  onRun: () => void;
  onCopy: () => void;
}

function FragmentRow({
  endpoint,
  expanded,
  params,
  body,
  result,
  copied,
  labels,
  onToggle,
  onParamChange,
  onBodyChange,
  onRun,
  onCopy,
}: FragmentRowProps) {
  return (
    <>
      <tr>
        <td>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`status-badge ${methodTone[endpoint.method]}`}>{endpoint.method}</span>
            <span className="font-medium">{endpoint.path}</span>
            {endpoint.hasBody ? <span className="muted text-caption">{labels.body}</span> : null}
          </div>
          <span className="muted block text-caption">{endpoint.summary}</span>
        </td>
        <td>
          {result ? (
            <span
              className={`status-badge ${
                result.skipped ? "status-warning" : result.ok ? "status-success" : "status-danger"
              }`}
            >
              {result.skipped ? labels.skipped : result.status || "ERR"}
            </span>
          ) : (
            <span className="muted">—</span>
          )}
        </td>
        <td className="tabular-nums">{result ? `${result.ms} ms` : "—"}</td>
        <td>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary px-2 py-1 text-xs" onClick={onRun}>
              <Play size={14} aria-hidden /> {labels.run}
            </button>
            <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={onToggle}>
              <ChevronDown size={14} className={expanded ? "rotate-180" : ""} aria-hidden />
              {endpoint.group}
            </button>
            {result ? (
              <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={onCopy}>
                {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
              </button>
            ) : null}
          </div>
        </td>
      </tr>
      {expanded ? (
        <tr>
          <td colSpan={4}>
            <div className="space-y-3 rounded-[var(--radius-md)] border border-line p-3">
              {endpoint.parameters.length > 0 ? (
                <div>
                  <span className="field-label">{labels.params}</span>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {endpoint.parameters.map((parameter) => (
                      <label key={`${parameter.location}-${parameter.name}`} className="block">
                        <span className="muted text-caption">
                          {parameter.name} ({parameter.location})
                        </span>
                        <input
                          className="control-input w-full min-w-0 w-full min-w-0"
                          value={params[parameter.name] ?? ""}
                          placeholder={parameter.required ? "required" : "optional"}
                          onChange={(event) => onParamChange(parameter.name, event.target.value)}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}
              {endpoint.hasBody || ["POST", "PUT", "PATCH"].includes(endpoint.method) ? (
                <label className="block">
                  <span className="field-label">{labels.body}</span>
                  <textarea
                    className="control-input w-full min-w-0 min-h-24 font-mono text-xs"
                    value={body}
                    placeholder="{}"
                    onChange={(event) => onBodyChange(event.target.value)}
                  />
                </label>
              ) : null}
              {result ? (
                <div>
                  <span className="field-label">{result.at}</span>
                  <pre className="max-h-56 overflow-auto rounded-[var(--radius-md)] bg-surface p-3 text-caption">
                    {result.preview}
                  </pre>
                </div>
              ) : null}
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}
