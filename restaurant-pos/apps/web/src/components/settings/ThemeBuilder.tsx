"use client";

import { useCallback, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Accessibility,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Eye,
  Heart,
  Pencil,
  Plus,
  Redo2,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import {
  Accordion,
  AccordionItem,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  ColorPicker,
  ColorSlider,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Select,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableContent,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@restaurant-pos/ui";
import { RESTAURANT_PALETTE } from "@restaurant-pos/configuration";
import NavigationLayoutControls from "@/components/settings/NavigationLayoutControls";
import {
  builderLabel,
  builderOptionLabel,
  COLOR_FIELD_GROUPS,
} from "@/components/settings/themeBuilderLabels";
import { THEME_PRESETS } from "@/lib/theme/themePresets";
import {
  evaluateMediaContrast,
  generateAccessibleColor,
  getAccessibleTextColor,
  parseColorStops,
  suggestAccessibleColors,
  suggestMediaOverlayOpacity,
  validateThemeTokens,
  validateWCAGContrast,
} from "@/lib/theme/color";
import {
  DEFAULT_THEME_BUILDER_CONFIG,
  createSectionId,
  getThemeBuilderValue,
  safeInternalHref,
  sanitizeThemeBuilderConfig,
  setThemeBuilderValue,
  type BuiltInNavKey,
  type ThemeColorKey,
  type ThemeMode,
  useThemeBuilderStore,
} from "@/store/themeBuilderStore";

const BUILDER_TABS = [
  { value: "general", label: "section.general" },
  { value: "colors", label: "section.colors" },
  { value: "layout", label: "section.layout" },
  { value: "typography", label: "section.typography" },
  { value: "effects", label: "section.effects" },
  { value: "advanced", label: "section.advanced" },
  { value: "accessibility", label: "section.accessibility" },
] as const;

type BuilderTab = (typeof BUILDER_TABS)[number]["value"];

export type ThemeBuilderScope = "full" | "designer" | "builder";

const SCOPE_TABS: Record<ThemeBuilderScope, readonly BuilderTab[]> = {
  full: BUILDER_TABS.map((tab) => tab.value),
  designer: ["general", "colors", "accessibility"],
  builder: ["general", "layout", "typography", "effects", "advanced"],
};

export interface ThemeBuilderProps {
  /** Full exposes every tab; designer/builder split the workspace by purpose. */
  scope?: ThemeBuilderScope;
}

const CHECKER_TOKENS: ThemeColorKey[] = [
  "textSecondary", "muted", "buttonPrimaryText", "buttonSecondaryText",
  "icon", "link", "cardTitle", "cardDescription", "sidebarForeground",
  "inputText", "tableHeaderText", "badgeSuccess", "badgeWarning", "badgeDanger",
];

type ControlOption = { id: string; label: string };

type SliderControl = {
  path: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
};

type SelectControl = {
  path: string;
  label: string;
  options: readonly string[];
};

type SwitchControl = {
  path: string;
  label: string;
};

/** App-wide color tokens edited from the General tab. */
const GENERAL_COLOR_KEYS: ThemeColorKey[] = [
  "background",
  "foreground",
  "muted",
  "border",
  "divider",
  "primary",
  "secondary",
  "accent",
];

function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= items.length) return items;
  const next = [...items];
  [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
  return next;
}

function parseColor(value: string, fallback: string): string | null {
  const input = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(input)) return input;
  if (/^#[0-9a-f]{3}$/.test(input)) {
    return `#${input[1]}${input[1]}${input[2]}${input[2]}${input[3]}${input[3]}`;
  }

  const rgb = input.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/);
  if (rgb) {
    const channels = rgb.slice(1, 4).map(Number);
    if (channels.every((channel) => channel >= 0 && channel <= 255)) {
      return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
    }
    return null;
  }

  const hsl = input.match(/^hsla?\(\s*(\d{1,3})\s*,\s*(\d{1,3})%\s*,\s*(\d{1,3})%/);
  if (hsl) {
    const [hue, saturation, lightness] = hsl.slice(1, 4).map(Number);
    if (hue > 360 || saturation > 100 || lightness > 100) return null;
    const s = saturation / 100;
    const l = lightness / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = l - c / 2;
    const sector = Math.floor(hue / 60) % 6;
    const rgbValues = [
      [c, x, 0],
      [x, c, 0],
      [0, c, x],
      [0, x, c],
      [x, 0, c],
      [c, 0, x],
    ][sector];
    return `#${rgbValues
      .map((channel) => Math.round((channel + m) * 255).toString(16).padStart(2, "0"))
      .join("")}`;
  }

  return fallback === "" ? null : null;
}

function RowShell({
  label,
  path,
  resetLabel,
  onReset,
  children,
}: {
  label: string;
  path: string;
  resetLabel: string;
  onReset: (path: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="theme-control-row">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="field-label mb-0">{label}</span>
        <button
          type="button"
          className="theme-reset-button"
          aria-label={`${resetLabel}: ${label}`}
          title={path}
          onClick={() => onReset(path)}
        >
          <RotateCcw size={12} aria-hidden />
        </button>
      </div>
      {children}
    </div>
  );
}

function ColorControl({
  label,
  path,
  mode,
  value,
  onChange,
  onReset,
  resetLabel,
  hint,
  warning,
}: {
  label: string;
  path: string;
  mode: ThemeMode;
  value: string;
  onChange: (mode: ThemeMode, key: ThemeColorKey, value: string) => void;
  onReset: (path: string) => void;
  resetLabel: string;
  hint: string;
  warning?: string;
}) {
  const [draft, setDraft] = useState(value);
  const key = path.split(".").pop() as ThemeColorKey;

  const commitDraft = () => {
    const next = parseColor(draft, value);
    if (next) {
      onChange(mode, key, next);
      setDraft(next);
    } else {
      setDraft(value);
    }
  };

  return (
    <RowShell label={label} path={path} resetLabel={resetLabel} onReset={onReset}>
      <ColorPicker
        value={value}
        onChange={(next) => {
          setDraft(next);
          onChange(mode, key, next);
        }}
      />
      <div className="mt-2 flex items-center gap-2">
        <input
          className="control-input w-full min-w-0 h-8 flex-1 font-mono text-caption uppercase"
          value={draft}
          aria-label={`${label} ${hint}`}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commitDraft}
          onKeyDown={(event) => {
            if (event.key === "Enter") commitDraft();
            if (event.key === "Escape") setDraft(value);
          }}
        />
        <Button
          type="button"
          variant="tertiary"
          size="sm"
          onClick={() => {
            const next = parseColor(draft, "");
            if (next) onChange(mode, key, next);
          }}
        >
          <Check size={13} aria-hidden />
        </Button>
      </div>
      {warning ? (
        <p className="mt-1 text-micro font-semibold text-warning" role="status">
          {warning}
        </p>
      ) : null}
    </RowShell>
  );
}

export default function ThemeBuilder({ scope = "full" }: ThemeBuilderProps) {
  const t = useTranslations();
  const locale = useLocale();
  const label = useCallback((key: string) => builderLabel(locale, key), [locale]);

  const config = useThemeBuilderStore((state) => state.config);
  const previewConfig = useThemeBuilderStore((state) => state.previewConfig);
  const library = useThemeBuilderStore((state) => state.library);
  const autoSave = useThemeBuilderStore((state) => state.autoSave);
  const dirty = useThemeBuilderStore((state) => state.dirty);
  const past = useThemeBuilderStore((state) => state.past);
  const future = useThemeBuilderStore((state) => state.future);
  const update = useThemeBuilderStore((state) => state.update);
  const reset = useThemeBuilderStore((state) => state.reset);
  const resetField = useThemeBuilderStore((state) => state.resetField);
  const undo = useThemeBuilderStore((state) => state.undo);
  const redo = useThemeBuilderStore((state) => state.redo);
  const setAutoSave = useThemeBuilderStore((state) => state.setAutoSave);
  const persist = useThemeBuilderStore((state) => state.persist);
  const applyPreset = useThemeBuilderStore((state) => state.applyPreset);
  const setDefaultTheme = useThemeBuilderStore((state) => state.setDefaultTheme);
  const setColor = useThemeBuilderStore((state) => state.setColor);
  const fixContrast = useThemeBuilderStore((state) => state.fixContrast);
  const saveTheme = useThemeBuilderStore((state) => state.saveTheme);
  const applySavedTheme = useThemeBuilderStore((state) => state.applySavedTheme);
  const duplicateTheme = useThemeBuilderStore((state) => state.duplicateTheme);
  const renameTheme = useThemeBuilderStore((state) => state.renameTheme);
  const deleteTheme = useThemeBuilderStore((state) => state.deleteTheme);
  const toggleFavorite = useThemeBuilderStore((state) => state.toggleFavorite);
  const exportConfig = useThemeBuilderStore((state) => state.exportConfig);
  const importConfig = useThemeBuilderStore((state) => state.importConfig);
  const beginPreview = useThemeBuilderStore((state) => state.beginPreview);
  const endPreview = useThemeBuilderStore((state) => state.endPreview);

  const visibleTabs = SCOPE_TABS[scope];
  const [tab, setTab] = useState<BuilderTab>(
    scope === "designer" ? "colors" : scope === "builder" ? "layout" : "general",
  );
  const [colorMode, setColorMode] = useState<ThemeMode>("light");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [saveName, setSaveName] = useState("");
  const [themeQuery, setThemeQuery] = useState("");
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [compareId, setCompareId] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const [notice, setNotice] = useState("");
  const [checkFg, setCheckFg] = useState<string>(RESTAURANT_PALETTE.light.primaryForeground);
  const [checkBg, setCheckBg] = useState<string>(RESTAURANT_PALETTE.light.primary);
  const [checkToken, setCheckToken] = useState<ThemeColorKey>("textSecondary");
  const [mediaStops, setMediaStops] = useState(
    [
      RESTAURANT_PALETTE.light.card,
      RESTAURANT_PALETTE.light.subtle,
      RESTAURANT_PALETTE.brand.black
    ].join(", ")
  );

  const optionsFor = (values: readonly string[]): ControlOption[] =>
    values.map((value) => ({ id: value, label: builderOptionLabel(locale, value) }));

  const read = (path: string): unknown => getThemeBuilderValue(config, path);

  const patch = (path: string, value: unknown) =>
    update((current) => setThemeBuilderValue(current, path, value));

  const patchNav = (key: BuiltInNavKey, change: Partial<{ visible: boolean; label: string }>) =>
    update((current) => ({
      ...current,
      navigation: current.navigation.map((entry) =>
        entry.key === key ? { ...entry, ...change } : entry
      ),
    }));

  const addSection = () =>
    update((current) => ({
      ...current,
      sections: [
        ...current.sections,
        {
          id: createSectionId(),
          title: t("themeBuilder.sections.newTitle"),
          body: "",
          linkLabel: "",
          href: "",
          visible: true,
          showInNav: false,
        },
      ],
    }));

  const patchSection = (id: string, change: Record<string, unknown>) =>
    update((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === id ? { ...section, ...change } : section
      ),
    }));

  const sliderRow = (control: SliderControl) => {
    const value = Number(read(control.path) ?? control.min);
    return (
      <RowShell
        key={control.path}
        label={label(control.label)}
        path={control.path}
        resetLabel={label("action.resetField")}
        onReset={resetField}
      >
        <ColorSlider
          min={control.min}
          max={control.max}
          step={control.step ?? 1}
          value={value}
          formatValue={(current) =>
            control.suffix === "%" ? `${current}%` : `${current}${control.suffix ?? "px"}`
          }
          onChange={(current) => patch(control.path, current)}
        />
      </RowShell>
    );
  };

  const selectRow = (control: SelectControl) => (
    <RowShell
      key={control.path}
      label={label(control.label)}
      path={control.path}
      resetLabel={label("action.resetField")}
      onReset={resetField}
    >
      <Select
        options={optionsFor(control.options)}
        value={String(read(control.path) ?? control.options[0])}
        onChange={(value) => patch(control.path, value)}
      />
    </RowShell>
  );

  const switchRow = (control: SwitchControl) => (
    <div key={control.path} className="theme-control-row">
      <div className="flex items-center justify-between gap-2">
        <Switch
          checked={Boolean(read(control.path))}
          label={label(control.label)}
          onCheckedChange={(checked) => patch(control.path, checked)}
        />
        <button
          type="button"
          className="theme-reset-button"
          aria-label={`${label("action.resetField")}: ${label(control.label)}`}
          title={control.path}
          onClick={() => resetField(control.path)}
        >
          <RotateCcw size={12} aria-hidden />
        </button>
      </div>
    </div>
  );

  const accordion = (key: string, title: string, controls: React.ReactNode) => (
    <AccordionItem key={key} value={key} title={label(title)}>
      <div className="theme-control-grid">{controls}</div>
    </AccordionItem>
  );

  const filteredThemes = library.themes.filter((theme) =>
    theme.name.toLowerCase().includes(themeQuery.trim().toLowerCase())
  );
  const recentThemes = library.recentIds
    .map((id) => library.themes.find((theme) => theme.id === id))
    .filter((theme): theme is NonNullable<typeof theme> => Boolean(theme));
  const compareTheme = library.themes.find((theme) => theme.id === compareId);
  const previewName = previewConfig?.themeName ?? "";
  const displayConfig = previewConfig ?? config;

  const contrastFindings = useMemo(
    () => validateThemeTokens(displayConfig.colors[colorMode], displayConfig.accessibility.target),
    [displayConfig, colorMode]
  );
  const globalContrastFindings = useMemo(
    () =>
      (["light", "dark"] as ThemeMode[]).flatMap((mode) =>
        validateThemeTokens(displayConfig.colors[mode], displayConfig.accessibility.target)
      ),
    [displayConfig]
  );
  const failingFindings = contrastFindings.filter((finding) => !finding.pass);
  const failingGlobalFindings = globalContrastFindings.filter((finding) => !finding.pass);
  const colorWarnings = useMemo(() => {
    const warnings: Partial<Record<ThemeColorKey, string>> = {};
    contrastFindings.forEach((finding) => {
      const key = finding.fg as ThemeColorKey;
      if (!finding.pass && !warnings[key]) {
        warnings[key] = `${finding.ratio.toFixed(2)}:1 < ${label("a11y.required")} ${finding.required}:1`;
      }
    });
    return warnings;
  }, [contrastFindings, label]);
  const checkResult = validateWCAGContrast(
    checkFg,
    checkBg,
    "text",
    displayConfig.accessibility.target
  );
  const checkerSuggestions = suggestAccessibleColors(
    checkFg,
    checkBg,
    displayConfig.accessibility.target === "AAA" ? 7 : 4.5
  );
  const mediaStopList = parseColorStops(mediaStops);
  const mediaOverlay = displayConfig.designTokens.mediaOverlay;
  const mediaFinding = evaluateMediaContrast(
    checkFg,
    mediaStopList,
    "text",
    displayConfig.accessibility.target,
    mediaOverlay
  );
  const mediaSuggestion = suggestMediaOverlayOpacity(
    mediaStopList,
    checkFg,
    displayConfig.accessibility.target,
    mediaOverlay.color
  );

  const applyPairFix = (foreground: ThemeColorKey, background: string, required: number) => {
    setColor(
      colorMode,
      foreground,
      generateAccessibleColor(displayConfig.colors[colorMode][foreground], background, required)
    );
  };

  const comparisonRows: Array<{ key: string; label: string; current: string; candidate: string }> = [
    {
      key: "primary",
      label: label("primary"),
      current: String(config.colors.light.primary),
      candidate: String(compareTheme?.config.colors.light.primary ?? ""),
    },
    {
      key: "sidebar",
      label: label("sidebar"),
      current: String(config.colors.light.sidebar),
      candidate: String(compareTheme?.config.colors.light.sidebar ?? ""),
    },
    {
      key: "cardRadius",
      label: label("cardRadius"),
      current: `${config.cardRadius}px`,
      candidate: `${compareTheme?.config.cardRadius ?? ""}px`,
    },
    {
      key: "density",
      label: label("density"),
      current: builderOptionLabel(locale, config.density),
      candidate: builderOptionLabel(locale, compareTheme?.config.density ?? ""),
    },
    {
      key: "bodyFont",
      label: label("typographyBodyFont"),
      current: builderOptionLabel(locale, config.typography.bodyFont),
      candidate: builderOptionLabel(locale, compareTheme?.config.typography.bodyFont ?? ""),
    },
  ];

  const handleImport = () => {
    try {
      const parsed = JSON.parse(importText) as unknown;
      const raw =
        parsed && typeof parsed === "object" && !Array.isArray(parsed)
          ? (parsed as Record<string, unknown>)
          : null;
      const candidate = raw?.config ?? parsed;
      const next = sanitizeThemeBuilderConfig(candidate);
      beginPreview(next);
      setImportError("");
      setImportOpen(false);
      setImportText("");
      setNotice(label("status.importSuccess"));
    } catch {
      setImportError(label("status.importError"));
    }
  };

  const handleExport = () => {
    const blob = new Blob([exportConfig()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${displayConfig.themeName || "theme"}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportConfig());
      setNotice(label("status.copied"));
    } catch {
      setNotice(label("status.importError"));
    }
  };

  const applyPendingPreview = () => {
    if (!previewConfig) return;
    if (!importConfig(JSON.stringify({ config: previewConfig }))) return;
    endPreview();
    setNotice(label("action.apply"));
  };

  return (
    <div className="space-y-4">
      {previewConfig ? (
        <div className="theme-preview-banner">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">{previewName}</p>
            <p className="truncate text-caption text-muted">{label("action.previewMode")}</p>
          </div>
          <Button type="button" size="sm" onClick={applyPendingPreview}>
            {label("action.apply")}
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={endPreview}>
            <X size={13} aria-hidden />
          </Button>
        </div>
      ) : null}

      {notice ? (
        <div className="theme-notice" role="status">
          <span className="min-w-0 flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label={t("common.actions.close")}>
            <X size={13} aria-hidden />
          </button>
        </div>
      ) : null}

      <div className="theme-toolbar-panel">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={past.length === 0}
            onClick={undo}
          >
            <Undo2 size={13} aria-hidden />
            {label("action.undo")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={future.length === 0}
            onClick={redo}
          >
            <Redo2 size={13} aria-hidden />
            {label("action.redo")}
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={() => setResetOpen(true)}>
            <RotateCcw size={13} aria-hidden />
            {label("action.resetAll")}
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={() => setImportOpen(true)}>
            <Upload size={13} aria-hidden />
            {label("action.import")}
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={handleExport}>
            <Download size={13} aria-hidden />
            {label("action.export")}
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={handleCopy}>
            <Copy size={13} aria-hidden />
            {label("action.copy")}
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <Switch
            checked={autoSave}
            label={label("action.autoSave")}
            onCheckedChange={setAutoSave}
          />
          <div className="flex items-center gap-2">
            <Badge tone={dirty ? "warning" : "success"} variant="dot">
              {label(dirty ? "status.unsaved" : "status.saved")}
            </Badge>
            {dirty ? (
              <Button type="button" size="sm" onClick={persist}>
                {t("common.actions.save")}
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as BuilderTab)} variant="primary" align="start">
        <TabsList label={t("themeBuilder.title")}>
          {BUILDER_TABS.filter((item) => visibleTabs.includes(item.value)).map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {label(item.label)}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="general" className="space-y-4 pt-4">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="section-title">{label("section.general")}</h3>
                <p className="field-help mt-0.5">{label("hint.customize")}</p>
              </div>
              <div className="theme-mode-switch" role="group" aria-label={t("themeBuilder.title")}>
                {(["light", "dark"] as ThemeMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={colorMode === mode}
                    className={colorMode === mode ? "is-active" : ""}
                    onClick={() => setColorMode(mode)}
                  >
                    {t(`themeBuilder.modes.${mode}`)}
                  </button>
                ))}
              </div>
            </div>
            <div className="panel-body space-y-4">
              <label className="block">
                <span className="field-label">{label("themeName")}</span>
                <input
                  className="control-input w-full min-w-0"
                  value={config.themeName}
                  placeholder={label("placeholder.themeName")}
                  onChange={(event) => patch("themeName", event.target.value)}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                {selectRow({ path: "appearance", label: "appearance", options: ["light", "dark", "system"] })}
                {selectRow({ path: "density", label: "density", options: ["compact", "comfortable", "spacious"] })}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {selectRow({ path: "typography.bodyFont", label: "typographyBodyFont", options: ["inter", "system", "tamil", "serif", "mono"] })}
                {sliderRow({ path: "typography.bodySize", label: "typographyBodySize", min: 11, max: 20 })}
                {sliderRow({ path: "layout.componentGap", label: "layoutComponentGap", min: 0, max: 32 })}
                {sliderRow({ path: "layout.transitionSpeed", label: "layoutTransitionSpeed", min: 0, max: 600, suffix: "ms" })}
              </div>
              <div>
                <h4 className="section-title mb-2">{label("section.colorsProperty")}</h4>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {GENERAL_COLOR_KEYS.map((key) => (
                    <ColorControl
                      key={`${colorMode}-${key}`}
                      label={label(key)}
                      path={`colors.${colorMode}.${key}`}
                      mode={colorMode}
                      value={config.colors[colorMode][key]}
                      hint={label("hint.hex")}
                      resetLabel={label("action.resetField")}
                      warning={colorWarnings[key]}
                      onChange={setColor}
                      onReset={resetField}
                    />
                  ))}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {selectRow({ path: "layout.hoverAnimation", label: "layoutHoverAnimation", options: ["none", "tint", "border", "lift"] })}
                {selectRow({ path: "layout.pageTransition", label: "layoutPageTransition", options: ["none", "fade", "slide"] })}
                <div className="sm:col-span-2">
                  {switchRow({ path: "layout.reducedMotion", label: "layoutReducedMotion" })}
                </div>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="section-title">{label("section.preview")}</h3>
              <Badge tone="success" variant="dot">{label("preview.active")}</Badge>
            </div>
            <div className="panel-body grid gap-3 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>{t("themeBuilder.preview.cardTitle")}</CardTitle>
                  <CardDescription>{t("themeBuilder.preview.cardBody")}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center gap-2">
                  <Button size="sm">{t("themeBuilder.preview.primary")}</Button>
                  <Button size="sm" variant="secondary">{t("themeBuilder.preview.secondary")}</Button>
                  <Badge tone="success" variant="soft">{label("preview.active")}</Badge>
                </CardContent>
              </Card>
              <Table>
                <TableContent>
                  <TableHeader>
                    <TableRow>
                      <TableColumn>{label("preview.item")}</TableColumn>
                      <TableColumn>{label("preview.status")}</TableColumn>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell>{label("preview.orderOne")}</TableCell>
                      <TableCell><Badge tone="info" variant="soft">{label("preview.preparing")}</Badge></TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>{label("preview.orderTwo")}</TableCell>
                      <TableCell><Badge tone="success" variant="soft">{label("preview.ready")}</Badge></TableCell>
                    </TableRow>
                  </TableBody>
                </TableContent>
              </Table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="colors" className="space-y-4 pt-4">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="section-title">{t("themeBuilder.colors.title")}</h3>
                <p className="field-help mt-0.5">{t("themeBuilder.colors.description")}</p>
              </div>
              <div className="theme-mode-switch" role="group" aria-label={t("themeBuilder.title")}>
                {(["light", "dark"] as ThemeMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={colorMode === mode}
                    className={colorMode === mode ? "is-active" : ""}
                    onClick={() => setColorMode(mode)}
                  >
                    {t(`themeBuilder.modes.${mode}`)}
                  </button>
                ))}
              </div>
            </div>
            <div className="panel-body space-y-5">
              {COLOR_FIELD_GROUPS.map((group) => (
                <div key={group.title}>
                  <h4 className="section-title">{label(group.title)}</h4>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    {group.keys.map((key) => (
                      <ColorControl
                        key={`${colorMode}-${key}`}
                        label={label(key)}
                        path={`colors.${colorMode}.${key}`}
                        mode={colorMode}
                        value={config.colors[colorMode][key]}
                        hint={label("hint.hex")}
                        resetLabel={label("action.resetField")}
                        warning={colorWarnings[key]}
                        onChange={setColor}
                        onReset={resetField}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="layout" className="pt-4">
          <div className="panel">
            <Accordion expandedKeys={expanded} onExpandedChange={setExpanded} selectionMode="multiple">
              {accordion(
                "density",
                "section.density",
                <>
                  {sliderRow({ path: "layout.pagePadding", label: "layoutPagePadding", min: 4, max: 40 })}
                  {sliderRow({ path: "layout.pagePaddingLg", label: "layoutPagePaddingLg", min: 8, max: 56 })}
                  {sliderRow({ path: "layout.sectionGap", label: "layoutSectionGap", min: 4, max: 56 })}
                  {sliderRow({ path: "layout.gridGap", label: "layoutGridGap", min: 4, max: 40 })}
                  {sliderRow({ path: "layout.componentGap", label: "layoutComponentGap", min: 0, max: 32 })}
                  {sliderRow({ path: "layout.verticalRhythm", label: "layoutVerticalRhythm", min: 8, max: 64 })}
                  {sliderRow({ path: "layout.dashboardColumns", label: "layoutDashboardColumns", min: 1, max: 6, suffix: "" })}
                </>
              )}
              {accordion(
                "structure",
                "section.structure",
                <>
                  {sliderRow({ path: "layout.contentMaxWidth", label: "layoutContentMaxWidth", min: 960, max: 2400 })}
                  {sliderRow({ path: "layout.borderIntensity", label: "layoutBorderIntensity", min: 0, max: 100, suffix: "%" })}
                  {sliderRow({ path: "layout.shadowIntensity", label: "layoutShadowIntensity", min: 0, max: 100, suffix: "%" })}
                  {sliderRow({ path: "layout.surfaceElevation", label: "layoutSurfaceElevation", min: 0, max: 4 })}
                  {selectRow({ path: "layout.sidebarPosition", label: "layoutSidebarPosition", options: ["left", "right"] })}
                  {selectRow({ path: "layout.backgroundTexture", label: "layoutBackgroundTexture", options: ["flat", "soft", "tinted"] })}
                </>
              )}
              {accordion(
                "navigationLayout",
                "section.navigationLayout",
                <NavigationLayoutControls />,
              )}
              {accordion(
                "motion",
                "section.motion",
                <>
                  {sliderRow({ path: "layout.animationIntensity", label: "layoutAnimationIntensity", min: 0, max: 100, suffix: "%" })}
                  {sliderRow({ path: "layout.transitionSpeed", label: "layoutTransitionSpeed", min: 0, max: 600, suffix: "ms" })}
                  {sliderRow({ path: "layout.blurIntensity", label: "layoutBlurIntensity", min: 0, max: 12 })}
                  {selectRow({ path: "layout.hoverAnimation", label: "layoutHoverAnimation", options: ["none", "tint", "border", "lift"] })}
                  {selectRow({ path: "layout.pageTransition", label: "layoutPageTransition", options: ["none", "fade", "slide"] })}
                  {selectRow({ path: "layout.scrollbarStyle", label: "layoutScrollbarStyle", options: ["default", "thin", "hidden"] })}
                  {switchRow({ path: "layout.focusAccessibility", label: "layoutFocusAccessibility" })}
                  {switchRow({ path: "layout.reducedMotion", label: "layoutReducedMotion" })}
                </>
              )}
            </Accordion>
          </div>
        </TabsContent>

        <TabsContent value="typography" className="pt-4">
          <div className="panel">
            <Accordion expandedKeys={expanded} onExpandedChange={setExpanded} selectionMode="multiple">
              {accordion(
                "fonts",
                "section.fonts",
                <>
                  {selectRow({ path: "typography.bodyFont", label: "typographyBodyFont", options: ["inter", "system", "tamil", "serif", "mono"] })}
                  {selectRow({ path: "typography.headingFont", label: "typographyHeadingFont", options: ["inter", "system", "tamil", "serif", "mono"] })}
                  {selectRow({ path: "typography.textTransform", label: "typographyTextTransform", options: ["none", "uppercase", "capitalize"] })}
                  {selectRow({ path: "typography.headingColorKey", label: "typographyHeadingColorKey", options: Object.keys(DEFAULT_THEME_BUILDER_CONFIG.colors.light) })}
                  {selectRow({ path: "typography.paragraphColorKey", label: "typographyParagraphColorKey", options: Object.keys(DEFAULT_THEME_BUILDER_CONFIG.colors.light) })}
                </>
              )}
              {accordion(
                "sizes",
                "section.sizes",
                <>
                  {sliderRow({ path: "typography.baseSize", label: "typographyBaseSize", min: 11, max: 20 })}
                  {sliderRow({ path: "typography.bodySize", label: "typographyBodySize", min: 11, max: 20 })}
                  {sliderRow({ path: "typography.smallSize", label: "typographySmallSize", min: 9, max: 16 })}
                  {sliderRow({ path: "typography.h1", label: "typographyH1", min: 18, max: 44 })}
                  {sliderRow({ path: "typography.h2", label: "typographyH2", min: 16, max: 40 })}
                  {sliderRow({ path: "typography.h3", label: "typographyH3", min: 14, max: 32 })}
                  {sliderRow({ path: "typography.h4", label: "typographyH4", min: 12, max: 28 })}
                  {sliderRow({ path: "typography.h5", label: "typographyH5", min: 11, max: 24 })}
                  {sliderRow({ path: "typography.h6", label: "typographyH6", min: 10, max: 20 })}
                </>
              )}
              {accordion(
                "text",
                "section.text",
                <>
                  {sliderRow({ path: "typography.weight", label: "typographyWeight", min: 300, max: 700, step: 100, suffix: "" })}
                  {sliderRow({ path: "typography.headingWeight", label: "typographyHeadingWeight", min: 400, max: 800, step: 100, suffix: "" })}
                  {sliderRow({ path: "typography.linkWeight", label: "typographyLinkWeight", min: 300, max: 800, step: 100, suffix: "" })}
                  {sliderRow({ path: "typography.lineHeight", label: "typographyLineHeight", min: 1, max: 2, step: 0.05, suffix: "" })}
                  {sliderRow({ path: "typography.letterSpacing", label: "typographyLetterSpacing", min: -1, max: 3, step: 0.1 })}
                  {switchRow({ path: "typography.linkUnderline", label: "typographyLinkUnderline" })}
                </>
              )}
            </Accordion>
          </div>
        </TabsContent>

        <TabsContent value="effects" className="pt-4">
          <div className="panel">
            <div className="panel-body space-y-4">
              {sliderRow({ path: "layout.shadowIntensity", label: "layoutShadowIntensity", min: 0, max: 100, suffix: "%" })}
              {sliderRow({ path: "layout.blurIntensity", label: "layoutBlurIntensity", min: 0, max: 12 })}
              {sliderRow({ path: "layout.animationIntensity", label: "layoutAnimationIntensity", min: 0, max: 100, suffix: "%" })}
              {sliderRow({ path: "layout.transitionSpeed", label: "layoutTransitionSpeed", min: 0, max: 600, suffix: "ms" })}
              {selectRow({ path: "layout.hoverAnimation", label: "layoutHoverAnimation", options: ["none", "tint", "border", "lift"] })}
              {selectRow({ path: "layout.pageTransition", label: "layoutPageTransition", options: ["none", "fade", "slide"] })}
              {selectRow({ path: "layout.backgroundTexture", label: "layoutBackgroundTexture", options: ["flat", "soft", "tinted"] })}
              {switchRow({ path: "showShadows", label: "showShadows" })}
              {switchRow({ path: "layout.focusAccessibility", label: "layoutFocusAccessibility" })}
              {switchRow({ path: "layout.reducedMotion", label: "layoutReducedMotion" })}
              {switchRow({ path: "overlays.modalShadow", label: "overlaysModalShadow" })}
              {switchRow({ path: "tables.shadow", label: "tablesShadow" })}
              {switchRow({ path: "sidebar.shadow", label: "sidebarShadow" })}
              {switchRow({ path: "sectionStyle.shadow", label: "sectionStyleShadow" })}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="advanced" className="space-y-4 pt-4">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="section-title">{label("studio.presets")}</h3>
                <p className="field-help mt-0.5">{label("hint.customize")}</p>
              </div>
              <Badge tone="info" variant="outline">{THEME_PRESETS.length}</Badge>
            </div>
            <div className="panel-body space-y-3">
              <div className="flex gap-2">
                <input
                  className="control-input w-full min-w-0 flex-1"
                  value={saveName}
                  placeholder={label("placeholder.themeName")}
                  aria-label={label("action.saveTheme")}
                  onChange={(event) => setSaveName(event.target.value)}
                />
                <Button
                  type="button"
                  onClick={() => {
                    const id = saveTheme(saveName);
                    if (id) setSaveName("");
                  }}
                >
                  <Plus size={13} aria-hidden />
                  {label("action.saveTheme")}
                </Button>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {THEME_PRESETS.map((preset) => (
                  <div key={preset.id} className="theme-library-item">
                    <span className="block min-w-0 truncate text-xs font-semibold" title={preset.description}>
                      {preset.name}
                    </span>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => beginPreview(preset.create(config))}
                      >
                        <Eye size={12} aria-hidden />
                        {label("action.previewMode")}
                      </Button>
                      <Button type="button" size="sm" variant="tertiary" onClick={() => applyPreset(preset.id)}>
                        {label("action.apply")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="tertiary"
                        aria-pressed={library.defaultThemeId === preset.id}
                        onClick={() => setDefaultTheme(preset.id)}
                      >
                        <Star size={12} aria-hidden />
                        {label("state.default")}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                <Button type="button" size="sm" variant="secondary" onClick={() => setImportOpen(true)}>
                  <Upload size={13} aria-hidden />
                  {label("action.import")}
                </Button>
                <Button type="button" size="sm" variant="secondary" onClick={handleExport}>
                  <Download size={13} aria-hidden />
                  {label("action.export")}
                </Button>
                <Button type="button" size="sm" variant="secondary" onClick={reset}>
                  <RotateCcw size={13} aria-hidden />
                  {label("action.resetAll")}
                </Button>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="section-title">{label("section.library")}</h3>
                <p className="field-help mt-0.5">{t("themeBuilder.subtitle")}</p>
              </div>
              <Badge tone="neutral" variant="outline">{library.themes.length}</Badge>
            </div>
            <div className="panel-body space-y-4">
              <div className="flex gap-2">
                <input
                  className="control-input w-full min-w-0 flex-1"
                  value={saveName}
                  placeholder={label("placeholder.themeName")}
                  onChange={(event) => setSaveName(event.target.value)}
                />
                <Button
                  type="button"
                  onClick={() => {
                    const id = saveTheme(saveName);
                    if (id) setSaveName("");
                  }}
                >
                  <Plus size={13} aria-hidden />
                  {label("action.saveTheme")}
                </Button>
              </div>

              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
                <input
                  className="control-input w-full min-w-0 pl-9"
                  value={themeQuery}
                  placeholder={label("placeholder.searchThemes")}
                  aria-label={label("placeholder.searchThemes")}
                  onChange={(event) => setThemeQuery(event.target.value)}
                />
              </div>

              {recentThemes.length > 0 ? (
                <div>
                  <h4 className="section-title">{label("status.saved")}</h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {recentThemes.map((theme) => (
                      <button
                        key={theme.id}
                        type="button"
                        className="chip"
                        onClick={() => beginPreview(theme.config)}
                      >
                        {theme.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {filteredThemes.length === 0 ? (
                <p className="muted rounded-[var(--radius-md)] border border-line bg-surface px-4 py-8 text-center text-sm">
                  {label("status.none")}
                </p>
              ) : (
                <ul className="space-y-2">
                  {filteredThemes.map((theme) => (
                    <li key={theme.id} className="theme-library-item">
                      <div className="flex min-w-0 items-center gap-2">
                        <button
                          type="button"
                          className="theme-reset-button"
                          aria-label={`${label("action.favorite")}: ${theme.name}`}
                          aria-pressed={theme.favorite}
                          onClick={() => toggleFavorite(theme.id)}
                        >
                          <Heart size={13} fill={theme.favorite ? "currentColor" : "none"} aria-hidden />
                        </button>
                        {renameId === theme.id ? (
                          <input
                            className="control-input w-full min-w-0 h-8 flex-1"
                            value={renameValue}
                            aria-label={label("status.rename")}
                            onChange={(event) => setRenameValue(event.target.value)}
                          />
                        ) : (
                          <span className="min-w-0 flex-1 truncate text-xs font-semibold">{theme.name}</span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        <Button type="button" size="sm" variant="secondary" onClick={() => beginPreview(theme.config)}>
                          <Eye size={12} aria-hidden />
                          {label("action.previewMode")}
                        </Button>
                        <Button type="button" size="sm" variant="tertiary" onClick={() => applySavedTheme(theme.id)}>
                          {label("action.apply")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="tertiary"
                          aria-pressed={library.defaultThemeId === theme.id}
                          onClick={() => setDefaultTheme(theme.id)}
                        >
                          <Star size={12} aria-hidden />
                          {label("state.default")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="tertiary"
                          onClick={() => {
                            if (renameId === theme.id) {
                              renameTheme(theme.id, renameValue);
                              setRenameId(null);
                            } else {
                              setRenameId(theme.id);
                              setRenameValue(theme.name);
                            }
                          }}
                        >
                          {renameId === theme.id ? <Check size={12} aria-hidden /> : <Pencil size={12} aria-hidden />}
                          {label("action.rename")}
                        </Button>
                        <Button type="button" size="sm" variant="tertiary" onClick={() => duplicateTheme(theme.id)}>
                          <Copy size={12} aria-hidden />
                          {label("action.duplicate")}
                        </Button>
                        <Button type="button" size="sm" variant="danger-soft" onClick={() => setDeleteId(theme.id)}>
                          <Trash2 size={12} aria-hidden />
                          {t("common.actions.delete")}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="section-title">{label("section.comparison")}</h3>
            </div>
            <div className="panel-body space-y-3">
              <Select
                options={[
                  { id: "", label: label("status.noComparison") },
                  ...library.themes.map((theme) => ({ id: theme.id, label: theme.name })),
                ]}
                value={compareId}
                onChange={setCompareId}
              />
              {compareTheme ? (
                <div className="theme-comparison">
                  <div className="theme-comparison-head">
                    <span>{t("common.actions.edit")}</span>
                    <span>{compareTheme.name}</span>
                  </div>
                  {comparisonRows.map((row) => (
                    <div key={row.key} className="theme-comparison-row">
                      <span>{row.label}</span>
                      <span>{row.current}</span>
                      <span>{row.candidate}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="panel">
            <Accordion expandedKeys={expanded} onExpandedChange={setExpanded} selectionMode="multiple">
              <AccordionItem value="navigation" title={label("section.navigation")}>
                <ul className="divide-y divide-line">
                  {config.navigation.map((preference, index) => {
                    const defaultLabel = t(`nav.${preference.key}`);
                    const locked = preference.key === "settings";
                    return (
                      <li key={preference.key} className="flex flex-wrap items-end gap-3 py-3 first:pt-0 last:pb-0">
                        <label className="min-w-40 flex-1">
                          <span className="field-label">{defaultLabel}</span>
                          <input
                            className="control-input w-full min-w-0"
                            value={preference.label}
                            placeholder={defaultLabel}
                            aria-label={t("themeBuilder.fields.label")}
                            onChange={(event) => patchNav(preference.key, { label: event.target.value })}
                          />
                        </label>
                        <Checkbox
                          checked={locked ? true : preference.visible}
                          disabled={locked}
                          label={t("themeBuilder.fields.visible")}
                          onCheckedChange={(checked) => patchNav(preference.key, { visible: checked })}
                        />
                        {locked ? <Badge tone="neutral" variant="outline">{t("themeBuilder.navigation.locked")}</Badge> : null}
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={index === 0}
                            aria-label={t("themeBuilder.navigation.moveUp")}
                            onClick={() =>
                              update((current) => ({
                                ...current,
                                navigation: moveItem(current.navigation, index, -1),
                              }))
                            }
                          >
                            <ArrowUp size={14} aria-hidden />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={index === config.navigation.length - 1}
                            aria-label={t("themeBuilder.navigation.moveDown")}
                            onClick={() =>
                              update((current) => ({
                                ...current,
                                navigation: moveItem(current.navigation, index, 1),
                              }))
                            }
                          >
                            <ArrowDown size={14} aria-hidden />
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </AccordionItem>

              <AccordionItem value="customSections" title={label("section.customSections")}>
                <div className="space-y-3">
                  <Button type="button" size="sm" onClick={addSection}>
                    <Plus size={14} aria-hidden />
                    {t("themeBuilder.sections.add")}
                  </Button>
                  {config.sections.length === 0 ? (
                    <p className="muted rounded-[var(--radius-md)] border border-line bg-surface px-4 py-8 text-center text-sm">
                      {t("themeBuilder.sections.empty")}
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {config.sections.map((section, index) => (
                        <li key={section.id} className="rounded-[var(--radius-md)] border border-line bg-surface p-4">
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <span className="section-title truncate">
                              {section.title.trim() || t("themeBuilder.sections.newTitle")}
                            </span>
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                disabled={index === 0}
                                aria-label={t("themeBuilder.sections.moveUp")}
                                onClick={() =>
                                  update((current) => ({
                                    ...current,
                                    sections: moveItem(current.sections, index, -1),
                                  }))
                                }
                              >
                                <ArrowUp size={14} aria-hidden />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                disabled={index === config.sections.length - 1}
                                aria-label={t("themeBuilder.sections.moveDown")}
                                onClick={() =>
                                  update((current) => ({
                                    ...current,
                                    sections: moveItem(current.sections, index, 1),
                                  }))
                                }
                              >
                                <ArrowDown size={14} aria-hidden />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={t("themeBuilder.sections.delete")}
                                onClick={() =>
                                  update((current) => ({
                                    ...current,
                                    sections: current.sections.filter((entry) => entry.id !== section.id),
                                  }))
                                }
                              >
                                <Trash2 size={14} aria-hidden />
                              </Button>
                            </div>
                          </div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <label>
                              <span className="field-label">{t("themeBuilder.fields.title")}</span>
                              <input
                                className="control-input w-full min-w-0"
                                value={section.title}
                                onChange={(event) => patchSection(section.id, { title: event.target.value })}
                              />
                            </label>
                            <label>
                              <span className="field-label">{t("themeBuilder.fields.linkLabel")}</span>
                              <input
                                className="control-input w-full min-w-0"
                                value={section.linkLabel}
                                onChange={(event) => patchSection(section.id, { linkLabel: event.target.value })}
                              />
                            </label>
                            <label className="sm:col-span-2">
                              <span className="field-label">{t("themeBuilder.fields.body")}</span>
                              <textarea
                                className="control-input w-full min-w-0 min-h-24 py-2"
                                value={section.body}
                                onChange={(event) => patchSection(section.id, { body: event.target.value })}
                              />
                            </label>
                            <label className="sm:col-span-2">
                              <span className="field-label">{t("themeBuilder.fields.linkHref")}</span>
                              <input
                                className="control-input w-full min-w-0"
                                placeholder="/orders"
                                value={section.href}
                                onChange={(event) => patchSection(section.id, { href: event.target.value })}
                              />
                              <span className="field-help">{t("themeBuilder.help.href")}</span>
                              {section.href && !safeInternalHref(section.href) ? (
                                <span className="mt-1 block text-xs text-danger">
                                  {t("themeBuilder.help.href")}
                                </span>
                              ) : null}
                            </label>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-line pt-3">
                            <Checkbox
                              checked={section.visible}
                              label={t("themeBuilder.fields.visible")}
                              onCheckedChange={(checked) => patchSection(section.id, { visible: checked })}
                            />
                            <Checkbox
                              checked={section.showInNav}
                              label={t("themeBuilder.fields.showInNav")}
                              onCheckedChange={(checked) => patchSection(section.id, { showInNav: checked })}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </AccordionItem>
            </Accordion>
          </div>
        </TabsContent>

        <TabsContent value="accessibility" className="space-y-4 pt-4">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="section-title">{label("section.accessibility")}</h3>
                <p className="field-help mt-0.5">{label("hint.customize")}</p>
              </div>
              <Badge tone={failingGlobalFindings.length === 0 ? "success" : "warning"} variant="dot">
                {globalContrastFindings.length - failingGlobalFindings.length}/{globalContrastFindings.length}
              </Badge>
            </div>
            <div className="panel-body space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                {switchRow({ path: "accessibility.autoContrast", label: "a11y.autoContrast" })}
                {switchRow({ path: "accessibility.warnOnFail", label: "a11y.warnOnFail" })}
              </div>
              {selectRow({
                path: "accessibility.target",
                label: "a11y.target",
                options: ["AA", "AAA"],
              })}
              <div className="theme-contrast-summary">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold">{label("a11y.globalSummary")}</p>
                  <p className="field-help mt-0.5">
                    {failingGlobalFindings.length === 0
                      ? label("a11y.noIssues")
                      : `${failingGlobalFindings.length} ${label("a11y.issues")}`}
                  </p>
                </div>
                <Button type="button" size="sm" onClick={() => fixContrast("all")}>
                  <Accessibility size={13} aria-hidden />
                  {label("a11y.fixAll")}
                </Button>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="section-title">{label("a11y.liveChecker")}</h3>
              <Badge tone={checkResult.pass ? "success" : "danger"} variant="outline">
                {checkResult.ratio.toFixed(2)}:1
              </Badge>
            </div>
            <div className="panel-body space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {(["fg", "bg"] as const).map((kind) => {
                  const value = kind === "fg" ? checkFg : checkBg;
                  const setValue = kind === "fg" ? setCheckFg : setCheckBg;
                  return (
                    <div key={kind}>
                      <span className="field-label">
                        {label(kind === "fg" ? "a11y.foreground" : "a11y.background")}
                      </span>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          className="theme-color-input"
                          value={value}
                          aria-label={`${label(kind === "fg" ? "a11y.foreground" : "a11y.background")} ${label("hint.hex")}`}
                          onChange={(event) => setValue(event.target.value.toLowerCase())}
                        />
                        <input
                          className="control-input w-full min-w-0 h-9 min-w-0 flex-1 font-mono text-xs uppercase"
                          value={value}
                          aria-label={label(kind === "fg" ? "a11y.foreground" : "a11y.background")}
                          onChange={(event) => {
                            const next = parseColor(event.target.value, "");
                            if (next) setValue(next);
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="theme-contrast-result">
                <div>
                  <p className="eyebrow">{label("a11y.ratio")}</p>
                  <p className="metric-value text-2xl">{checkResult.ratio.toFixed(2)}:1</p>
                  <p className="field-help mt-0.5">
                    {label("a11y.required")}: {checkResult.required}:1
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone={checkResult.aa ? "success" : "danger"} variant="outline">
                    {label("a11y.aa")}
                  </Badge>
                  <Badge tone={checkResult.aaa ? "success" : "warning"} variant="outline">
                    {label("a11y.aaa")}
                  </Badge>
                </div>
              </div>

              <div
                className="theme-contrast-preview"
                style={{ backgroundColor: checkBg, color: checkFg }}
              >
                <p className="text-xs">{label("a11y.previewText")}</p>
                <p className="mt-1 text-xl font-bold">{label("a11y.previewHeading")}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="button" className="theme-contrast-preview-button">
                    <Eye size={13} aria-hidden />
                    {label("a11y.previewButton")}
                  </button>
                  <span className="theme-contrast-preview-badge">AA</span>
                </div>
              </div>

              <div>
                <p className="field-label mb-2">{label("a11y.suggestions")}</p>
                <div className="flex flex-wrap gap-2">
                  {checkerSuggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      className="theme-contrast-suggestion"
                      style={{
                        backgroundColor: suggestion,
                        color: getAccessibleTextColor(suggestion),
                      }}
                      onClick={() => setCheckFg(suggestion)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-end gap-2">
                <label className="min-w-0 flex-1">
                  <span className="field-label">{label("a11y.applyTo")}</span>
                  <Select
                    options={CHECKER_TOKENS.map((token) => ({
                      id: token,
                      label: label(token),
                    }))}
                    value={checkToken}
                    onChange={(value) => setCheckToken(value as ThemeColorKey)}
                  />
                </label>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const fixed = generateAccessibleColor(
                      checkFg,
                      checkBg,
                      displayConfig.accessibility.target === "AAA" ? 7 : 4.5
                    );
                    setCheckFg(fixed);
                    setColor(colorMode, checkToken, fixed);
                  }}
                >
                  {label("a11y.fixContrast")}
                </Button>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="section-title">{label("section.mediaContrast")}</h3>
              <Badge
                tone={mediaFinding?.pass ? "success" : mediaFinding?.status === "warning" ? "warning" : "danger"}
                variant="outline"
              >
                {label(
                  mediaFinding?.pass
                    ? "a11y.pass"
                    : mediaFinding?.status === "warning"
                      ? "a11y.warning"
                      : "a11y.fail"
                )}
              </Badge>
            </div>
            <div className="panel-body space-y-3">
              <p className="field-help mt-0">{label("a11y.mediaHint")}</p>
              <label className="block">
                <span className="field-label">{label("a11y.mediaStops")}</span>
                <input
                  className="control-input w-full min-w-0 font-mono text-xs"
                  value={mediaStops}
                  aria-label={label("a11y.mediaStops")}
                  onChange={(event) => setMediaStops(event.target.value)}
                  placeholder={label("placeholder.mediaStops")}
                />
              </label>

              <div className="theme-readable-media theme-media-preview"
                style={{
                  backgroundImage: mediaStopList.length
                    ? `linear-gradient(135deg, ${mediaStopList.join(", ")})`
                    : "none",
                  color: checkFg,
                }}
              >
                <div data-theme-media-content>
                  <p className="text-xs font-semibold">{checkFg}</p>
                  <p className="font-mono text-micro">
                    {mediaFinding
                      ? `${mediaFinding.ratio.toFixed(2)}:1 · ${mediaFinding.sourceBackground} → ${mediaFinding.overlayBackground}`
                      : "—"}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Switch
                  checked={mediaOverlay.enabled}
                  label={label("a11y.mediaOverlay")}
                  onCheckedChange={(checked) =>
                    patch("designTokens.mediaOverlay.enabled", checked)
                  }
                />
                <label className="block">
                  <span className="field-label">{label("a11y.mediaOverlayColor")}</span>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      className="theme-color-input"
                      value={mediaOverlay.color}
                      aria-label={label("a11y.mediaOverlayColor")}
                      onChange={(event) =>
                        patch("designTokens.mediaOverlay.color", event.target.value.toLowerCase())
                      }
                    />
                    <span className="control-input w-full min-w-0 flex items-center font-mono text-xs uppercase">
                      {mediaOverlay.color}
                    </span>
                  </div>
                </label>
              </div>

              <label className="block">
                <span className="field-label">
                  {label("a11y.mediaOverlayOpacity")}: {mediaOverlay.opacity}%
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={mediaOverlay.opacity}
                  aria-label={label("a11y.mediaOverlayOpacity")}
                  className="theme-range-input w-full accent-current"
                  onChange={(event) =>
                    patch("designTokens.mediaOverlay.opacity", Number(event.target.value))
                  }
                />
              </label>

              <p className="field-help">
                {label("a11y.mediaHardest")}: {mediaFinding?.sourceBackground ?? "—"}
              </p>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={mediaStopList.length === 0}
                onClick={() => {
                  patch("designTokens.mediaOverlay.enabled", true);
                  patch("designTokens.mediaOverlay.opacity", mediaSuggestion.opacity);
                }}
              >
                <Accessibility size={13} aria-hidden />
                {label("a11y.mediaSuggest")} ({mediaSuggestion.opacity}%)
              </Button>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="section-title">{label("section.contrastAudit")}</h3>
              <Badge tone={failingFindings.length === 0 ? "success" : "warning"} variant="outline">
                {failingFindings.length}
              </Badge>
            </div>
            <div className="panel-body">
              <div className="theme-contrast-list">
                {contrastFindings.map((finding) => (
                  <div key={finding.id} className="theme-contrast-row">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{label(finding.fg)}</p>
                      <p className="truncate font-mono text-micro opacity-70">
                        {finding.foreground} / {finding.background}
                      </p>
                    </div>
                    <span className="font-mono text-caption">{finding.ratio.toFixed(2)}:1</span>
                    <Badge
                      tone={finding.pass ? "success" : finding.status === "warning" ? "warning" : "danger"}
                      variant="outline"
                    >
                      {label(
                        finding.pass
                          ? "a11y.pass"
                          : finding.status === "warning"
                            ? "a11y.warning"
                            : "a11y.fail"
                      )}
                    </Badge>
                    {!finding.pass ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="tertiary"
                        onClick={() =>
                          applyPairFix(
                            finding.fg as ThemeColorKey,
                            finding.background,
                            finding.required
                          )
                        }
                      >
                        {label("a11y.fixPair")}
                      </Button>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent closeLabel={t("common.actions.close")}>
          <DialogHeader>
            <DialogTitle>{label("status.resetTitle")}</DialogTitle>
            <DialogDescription>{label("status.resetBody")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="justify-end">
            <Button type="button" variant="secondary" onClick={() => setResetOpen(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => {
                reset();
                setResetOpen(false);
              }}
            >
              {label("action.resetAll")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteId)} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent closeLabel={t("common.actions.close")}>
          <DialogHeader>
            <DialogTitle>{label("status.deleteTitle")}</DialogTitle>
            <DialogDescription>{label("status.deleteBody")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="justify-end">
            <Button type="button" variant="secondary" onClick={() => setDeleteId(null)}>
              {t("common.actions.cancel")}
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => {
                if (deleteId) deleteTheme(deleteId);
                setDeleteId(null);
              }}
            >
              {t("common.actions.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent closeLabel={t("common.actions.close")}>
          <DialogHeader>
            <DialogTitle>{label("status.importTitle")}</DialogTitle>
            <DialogDescription>{label("status.importBody")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <input
              type="file"
              accept="application/json,.json"
              aria-label={label("action.import")}
              className="control-input w-full min-w-0"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                setImportText(await file.text());
                setImportError("");
              }}
            />
            <textarea
              className="control-input w-full min-w-0 min-h-48 font-mono text-xs"
              value={importText}
              aria-label={label("status.importTitle")}
              placeholder='{ "config": { ... } }'
              onChange={(event) => {
                setImportText(event.target.value);
                setImportError("");
              }}
            />
            {importError ? <p className="text-xs text-danger">{importError}</p> : null}
          </div>
          <DialogFooter className="justify-end">
            <Button type="button" variant="secondary" onClick={() => setImportOpen(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button type="button" onClick={handleImport} disabled={!importText.trim()}>
              {label("action.import")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
