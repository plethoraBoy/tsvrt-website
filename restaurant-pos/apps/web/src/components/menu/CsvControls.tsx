"use client";

import { useState, type ChangeEvent } from "react";
import { useTranslations } from "next-intl";
import { Download, Upload } from "lucide-react";
import api from "@/lib/api";
import { parseMenuCsv } from "@/lib/menu/csv";

interface ImportResult {
  dryRun: boolean;
  total: number;
  created: number;
  updated: number;
}

export function CsvControls({ onImported }: { onImported: () => void }) {
  const t = useTranslations();
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const exportCsv = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const response = await api.get<Blob>("/menu-csv/export", { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "menu-items.csv";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setMessage(t("menu.csv.exportFailed"));
    } finally {
      setBusy(false);
    }
  };

  const importCsv = async () => {
    if (!file) return;
    setBusy(true);
    setMessage(null);
    try {
      const text = await file.text();
      parseMenuCsv(text);
      const response = await api.post<ImportResult>("/menu-csv/import", { csv: text });
      setMessage(t("menu.csv.imported", { total: response.data.total, created: response.data.created, updated: response.data.updated }));
      setFile(null);
      onImported();
    } catch (error) {
      const detail = error instanceof Error ? error.message : t("common.states.error");
      setMessage(t("menu.csv.invalid", { detail }));
    } finally {
      setBusy(false);
    }
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setFile(event.target.files?.[0] ?? null);
    setMessage(null);
  };

  return (
    <div className="card flex flex-wrap items-center gap-2 p-3">
      <input className="control-input text-sm" type="file" accept=".csv,text/csv" onChange={onFileChange} aria-label={t("menu.csv.file")} />
      <button type="button" className="btn-secondary text-sm" disabled={!file || busy} onClick={() => void importCsv()}>
        <Upload size={14} className="mr-1 inline" /> {t("common.actions.import")}
      </button>
      <button type="button" className="btn-secondary text-sm" disabled={busy} onClick={() => void exportCsv()}>
        <Download size={14} className="mr-1 inline" /> {t("common.actions.export")}
      </button>
      {message ? <span className="muted text-xs">{message}</span> : null}
    </div>
  );
}
