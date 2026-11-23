"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, RotateCcw } from "lucide-react";
import { Badge, Button, ColorPicker, Select } from "@restaurant-pos/ui";
import { builderLabel, builderOptionLabel } from "@/components/settings/themeBuilderLabels";
import {
  DEFAULT_THEME_BUILDER_CONFIG,
  getThemeBuilderValue,
  setThemeBuilderValue,
  useThemeBuilderStore,
  type ThemeAppearance,
  type ThemeColorKey,
  type ThemeMode,
} from "@/store/themeBuilderStore";
import { useThemeModeAuthority } from "@/store/themeStore";

const APPEARANCE_OPTIONS = ["light", "dark", "system"] as const;
const DENSITY_OPTIONS = ["compact", "comfortable", "spacious"] as const;
const FONT_OPTIONS = ["inter", "system", "tamil", "serif", "mono"] as const;
const TRANSITION_OPTIONS = ["none", "fade", "slide"] as const;

const FONT_SCALES = [
  { id: "90", baseSize: 13 },
  { id: "100", baseSize: 14 },
  { id: "115", baseSize: 16 },
  { id: "130", baseSize: 18 },
] as const;

const SPACING_SCALES = [
  { id: "80", sectionGap: 16, gridGap: 12, componentGap: 6, verticalRhythm: 16 },
  { id: "100", sectionGap: 20, gridGap: 16, componentGap: 8, verticalRhythm: 20 },
  { id: "120", sectionGap: 24, gridGap: 20, componentGap: 10, verticalRhythm: 24 },
  { id: "140", sectionGap: 28, gridGap: 24, componentGap: 12, verticalRhythm: 28 },
] as const;

const ANIMATION_SPEEDS = [
  { id: "50", value: 50 },
  { id: "100", value: 100 },
  { id: "150", value: 150 },
] as const;

/** The only color tokens owned by the general settings surface. */
const GENERAL_COLOR_KEYS: Array<{ key: ThemeColorKey; label: string }> = [
  { key: "background", label: "background" },
  { key: "foreground", label: "mainText" },
  { key: "muted", label: "muted" },
  { key: "border", label: "border" },
  { key: "divider", label: "divider" },
  { key: "primary", label: "primary" },
  { key: "secondary", label: "secondary" },
  { key: "accent", label: "accent" },
];

function parseColor(value: string): string | null {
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

  return null;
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
    <div className="theme-control-row" data-global-setting={path}>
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

function DebouncedInput({
  value,
  label,
  placeholder,
  onCommit,
}: {
  value: string;
  label: string;
  placeholder?: string;
  onCommit: (value: string) => void;
}) {
  // Callers key this component by `value`, so an external change remounts the
  // draft instead of synchronising state inside an effect.
  const [draft, setDraft] = useState(value);
  const commitRef = useRef(onCommit);

  useEffect(() => {
    commitRef.current = onCommit;
  }, [onCommit]);

  useEffect(() => {
    if (draft === value) return;
    const timer = window.setTimeout(() => commitRef.current(draft), 180);
    return () => window.clearTimeout(timer);
  }, [draft, value]);

  return (
    <input
      className="control-input w-full min-w-0"
      value={draft}
      placeholder={placeholder}
      aria-label={label}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => commitRef.current(draft)}
      onKeyDown={(event) => {
        if (event.key === "Enter") commitRef.current(draft);
      }}
    />
  );
}

function GlobalColorControl({
  colorKey,
  label,
  mode,
  value,
  hint,
  resetLabel,
  onChange,
  onReset,
}: {
  colorKey: ThemeColorKey;
  label: string;
  mode: ThemeMode;
  value: string;
  hint: string;
  resetLabel: string;
  onChange: (mode: ThemeMode, key: ThemeColorKey, value: string) => void;
  onReset: (path: string) => void;
}) {
  const path = `colors.${mode}.${colorKey}`;
  // The caller includes `value` in the key, so external resets remount the
  // draft without a synchronous setState effect.
  const [draft, setDraft] = useState(value);
  const commitRef = useRef(onChange);

  useEffect(() => {
    commitRef.current = onChange;
  }, [onChange]);

  const commit = useCallback(() => {
    const next = parseColor(draft);
    if (next) {
      commitRef.current(mode, colorKey, next);
      setDraft(next);
      return;
    }
    setDraft(value);
  }, [colorKey, draft, mode, value]);

  useEffect(() => {
    if (draft === value || !parseColor(draft)) return;
    const timer = window.setTimeout(commit, 180);
    return () => window.clearTimeout(timer);
  }, [commit, draft, value]);

  return (
    <RowShell label={label} path={path} resetLabel={resetLabel} onReset={onReset}>
      <ColorPicker
        value={value}
        onChange={(next) => {
          setDraft(next);
          commitRef.current(mode, colorKey, next);
        }}
      />
      <div className="mt-2 flex items-center gap-2">
        <input
          className="control-input h-8 w-full min-w-0 flex-1 font-mono text-caption uppercase"
          value={draft}
          aria-label={`${label} ${hint}`}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") commit();
          }}
        />
        <Button type="button" variant="tertiary" size="sm" onClick={commit} aria-label={`${label} ${hint}`}>
          <Check size={13} aria-hidden />
        </Button>
      </div>
    </RowShell>
  );
}

export default function ThemeBuilder() {
  const t = useTranslations();
  const locale = useLocale();
  const label = useCallback((key: string) => builderLabel(locale, key), [locale]);

  const config = useThemeBuilderStore((state) => state.config);
  const update = useThemeBuilderStore((state) => state.update);
  const resetField = useThemeBuilderStore((state) => state.resetField);
  const setColor = useThemeBuilderStore((state) => state.setColor);
  const setAppearance = useThemeBuilderStore((state) => state.setAppearance);
  const { preference: appearancePreference } = useThemeModeAuthority();

  const [colorMode, setColorMode] = useState<ThemeMode>("light");

  const patch = useCallback(
    (path: string, value: unknown) => {
      update((current) => setThemeBuilderValue(current, path, value));
    },
    [update]
  );

  const patchMany = useCallback(
    (entries: Array<[string, unknown]>) => {
      update((current) =>
        entries.reduce<typeof current>(
          (next, [path, value]) => setThemeBuilderValue(next, path, value) as typeof next,
          current
        )
      );
    },
    [update]
  );

  const resetPaths = useCallback(
    (paths: string[]) => {
      update((current) =>
        paths.reduce<typeof current>((next, path) => {
          const fallback = getThemeBuilderValue(DEFAULT_THEME_BUILDER_CONFIG, path);
          return fallback === undefined ? next : (setThemeBuilderValue(next, path, fallback) as typeof next);
        }, current)
      );
    },
    [update]
  );

  const fontScale =
    FONT_SCALES.find((scale) => scale.baseSize === config.typography.baseSize)?.id ?? "100";
  const spacingScale =
    SPACING_SCALES.find((scale) => scale.sectionGap === config.layout.sectionGap)?.id ?? "100";
  const animationSpeed =
    ANIMATION_SPEEDS.find((speed) => speed.value === config.layout.animationIntensity)?.id ?? "100";

  return (
    <section className="panel overflow-hidden" aria-label={label("generalSettings")}>
      <div className="panel-header flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="section-title">{label("generalSettings")}</h2>
          <p className="field-help mt-0.5">{label("hint.customize")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="info" variant="outline">{config.themeName || label("placeholder.themeName")}</Badge>
          <div className="theme-mode-switch" role="group" aria-label={t("themeBuilder.title")}>
            {(["light", "dark"] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={colorMode === mode}
                onClick={() => setColorMode(mode)}
              >
                {t(`themeBuilder.modes.${mode}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="panel-body grid min-w-0 gap-4 lg:grid-cols-2">
        <RowShell
          label={label("themeName")}
          path="themeName"
          resetLabel={label("action.resetField")}
          onReset={resetField}
        >
          <DebouncedInput
            key={`theme-name:${config.themeName}`}
            value={config.themeName}
            label={label("themeName")}
            placeholder={label("placeholder.themeName")}
            onCommit={(value) => patch("themeName", value)}
          />
        </RowShell>

        <div className="grid gap-3 sm:grid-cols-2">
          <RowShell
            label={label("appearance")}
            path="appearance"
            resetLabel={label("action.resetField")}
            onReset={() => setAppearance(DEFAULT_THEME_BUILDER_CONFIG.appearance as ThemeAppearance)}
          >
            <Select
              label={label("appearance")}
              options={APPEARANCE_OPTIONS.map((value) => ({
                id: value,
                label: builderOptionLabel(locale, value),
              }))}
              value={appearancePreference}
              onChange={(value) => setAppearance(value as ThemeAppearance)}
            />
          </RowShell>
          <RowShell
            label={label("density")}
            path="density"
            resetLabel={label("action.resetField")}
            onReset={resetField}
          >
            <Select
              label={label("density")}
              options={DENSITY_OPTIONS.map((value) => ({
                id: value,
                label: builderOptionLabel(locale, value),
              }))}
              value={config.density}
              onChange={(value) => patch("density", value)}
            />
          </RowShell>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <RowShell
            label={label("typographyBodyFont")}
            path="typography.bodyFont"
            resetLabel={label("action.resetField")}
            onReset={resetField}
          >
            <Select
              label={label("typographyBodyFont")}
              options={FONT_OPTIONS.map((value) => ({
                id: value,
                label: builderOptionLabel(locale, value),
              }))}
              value={config.typography.bodyFont}
              onChange={(value) => patch("typography.bodyFont", value)}
            />
          </RowShell>
          <RowShell
            label={label("fontScale")}
            path="typography.baseSize"
            resetLabel={label("action.resetField")}
            onReset={() =>
              resetPaths([
                "typography.baseSize",
                "typography.bodySize",
                "typography.smallSize",
              ])
            }
          >
            <Select
              label={label("fontScale")}
              options={FONT_SCALES.map((scale) => ({ id: scale.id, label: `${scale.id}%` }))}
              value={fontScale}
              onChange={(value) => {
                const scale = FONT_SCALES.find((item) => item.id === value);
                if (!scale) return;
                patchMany([
                  ["typography.baseSize", scale.baseSize],
                  ["typography.bodySize", scale.baseSize],
                  ["typography.smallSize", Math.max(9, scale.baseSize - 2)],
                ]);
              }}
            />
          </RowShell>
          <RowShell
            label={label("spacingScale")}
            path="layout.sectionGap"
            resetLabel={label("action.resetField")}
            onReset={() =>
              resetPaths([
                "layout.sectionGap",
                "layout.gridGap",
                "layout.componentGap",
                "layout.verticalRhythm",
              ])
            }
          >
            <Select
              label={label("spacingScale")}
              options={SPACING_SCALES.map((scale) => ({ id: scale.id, label: `${scale.id}%` }))}
              value={spacingScale}
              onChange={(value) => {
                const scale = SPACING_SCALES.find((item) => item.id === value);
                if (!scale) return;
                patchMany([
                  ["layout.sectionGap", scale.sectionGap],
                  ["layout.gridGap", scale.gridGap],
                  ["layout.componentGap", scale.componentGap],
                  ["layout.verticalRhythm", scale.verticalRhythm],
                ]);
              }}
            />
          </RowShell>
          <RowShell
            label={label("animationSpeed")}
            path="layout.animationIntensity"
            resetLabel={label("action.resetField")}
            onReset={resetField}
          >
            <Select
              label={label("animationSpeed")}
              options={ANIMATION_SPEEDS.map((speed) => ({ id: speed.id, label: `${speed.id}%` }))}
              value={animationSpeed}
              onChange={(value) => {
                const speed = ANIMATION_SPEEDS.find((item) => item.id === value);
                if (speed) patch("layout.animationIntensity", speed.value);
              }}
            />
          </RowShell>
        </div>

        <RowShell
          label={label("transitions")}
          path="layout.pageTransition"
          resetLabel={label("action.resetField")}
          onReset={resetField}
        >
          <Select
            label={label("transitions")}
            options={TRANSITION_OPTIONS.map((value) => ({
              id: value,
              label: builderOptionLabel(locale, value),
            }))}
            value={config.layout.pageTransition}
            onChange={(value) => patch("layout.pageTransition", value)}
          />
        </RowShell>
      </div>

      <div className="border-t border-line px-4 py-4 sm:px-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="section-title">{label("section.colorsProperty")}</h3>
          <p className="text-micro text-muted">{t(`themeBuilder.modes.${colorMode}`)}</p>
        </div>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GENERAL_COLOR_KEYS.map(({ key, label: labelKey }) => (
            <GlobalColorControl
              key={`${colorMode}-${key}-${config.colors[colorMode][key]}`}
              colorKey={key}
              label={label(labelKey)}
              mode={colorMode}
              value={config.colors[colorMode][key]}
              hint={label("hint.hex")}
              resetLabel={label("action.resetField")}
              onChange={setColor}
              onReset={resetField}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
