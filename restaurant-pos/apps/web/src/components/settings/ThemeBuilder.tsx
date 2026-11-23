"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Badge, Button, ColorPicker, Select } from "@restaurant-pos/ui";
import { builderLabel, builderOptionLabel } from "@/components/settings/themeBuilderLabels";
import { describeColor, parseColorInput } from "@/lib/theme/color";
import {
  COLOR_KEYS,
  DEFAULT_THEME_BUILDER_CONFIG,
  createSectionId,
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
const BORDER_STYLE_OPTIONS = ["solid", "dashed", "none"] as const;
const RADIUS_SCALE_OPTIONS = ["none", "xs", "sm", "md", "lg", "xl", "custom"] as const;
const SIDEBAR_POSITION_OPTIONS = ["left", "right"] as const;
const TEXT_TRANSFORM_OPTIONS = ["none", "uppercase", "capitalize"] as const;
const BACKGROUND_TEXTURE_OPTIONS = ["flat", "soft", "tinted"] as const;
const SCROLLBAR_OPTIONS = ["default", "thin", "hidden"] as const;
const HOVER_OPTIONS = ["none", "tint", "border", "lift"] as const;
const WCAG_OPTIONS = ["AA", "AAA"] as const;
const COLOR_KEY_OPTIONS = COLOR_KEYS;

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

const GENERAL_COLOR_KEYS: ThemeColorKey[] = [
  "background", "foreground", "muted", "border", "divider", "primary", "secondary", "accent",
];

const COLOR_GROUPS: Array<{ title: string; keys: ThemeColorKey[] }> = [
  {
    title: "Core colors",
    keys: ["background", "foreground", "card", "surface", "secondary", "accent", "primary", "header", "navigation", "textSecondary", "muted", "border", "divider"],
  },
  {
    title: "Interactive colors",
    keys: ["hover", "active", "focus", "selection", "link"],
  },
  {
    title: "Button colors",
    keys: ["buttonPrimary", "buttonPrimaryText", "buttonPrimaryHover", "buttonSecondary", "buttonSecondaryText", "buttonSuccess", "buttonDanger", "buttonWarning", "buttonOutline", "buttonGhost", "buttonBorder", "buttonHover", "buttonActive", "buttonDisabled"],
  },
  {
    title: "Card and section colors",
    keys: ["cardBorder", "cardTitle", "cardDescription", "sectionBackground", "sectionBorder", "sectionTitle", "sectionSubtitle"],
  },
  {
    title: "Navigation colors",
    keys: ["sidebar", "sidebarForeground", "sidebarMuted", "sidebarActive", "sidebarBorder", "sidebarIcon", "sidebarIndicator", "topbarText", "searchBackground", "searchBorder"],
  },
  {
    title: "Form colors",
    keys: ["inputBackground", "inputText", "inputPlaceholder", "inputBorder", "inputFocus", "inputError", "inputSuccess"],
  },
  {
    title: "Table colors",
    keys: ["tableHeader", "tableHeaderText", "tableBody", "tableAlt", "tableHover", "tableBorder"],
  },
  {
    title: "Overlay colors",
    keys: ["modalBackground", "backdrop", "dropdownBackground", "tooltipBackground", "tooltipText"],
  },
  {
    title: "Badge and icon colors",
    keys: ["badgeSuccess", "badgeWarning", "badgeDanger", "badgeInfo", "badgeNeutral", "icon", "iconHover", "iconActive"],
  },
];

function humanize(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (letter) => letter.toUpperCase());
}

function pathLabel(path: string): string {
  return path
    .split(".")
    .filter((segment) => !/^\d+$/.test(segment))
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join("");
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

/**
 * Expanded token groups are mounted only when opened. Essential groups pass
 * `immediate`, so their inputs stay in the initial DOM for quick editing and
 * tests; deeper authoring stays available without hundreds of inputs on every
 * designer render.
 */
function TokenGroup({
  title,
  description,
  immediate = false,
  children,
}: {
  title: string;
  description?: string;
  immediate?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const heading = (
    <div className="min-w-0">
      <h3 className="section-title">{title}</h3>
      {description ? <p className="field-help mt-0.5">{description}</p> : null}
    </div>
  );

  if (immediate) {
    return (
      <section className="border-t border-line px-4 py-4 sm:px-5">
        <div className="mb-3">{heading}</div>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {children}
        </div>
      </section>
    );
  }

  return (
    <details
      className="border-t border-line"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
        {heading}
        <Badge tone={open ? "success" : "neutral"} variant="outline">
          {open ? "Editing" : "Expand"}
        </Badge>
      </summary>
      {open ? (
        <div className="grid min-w-0 gap-3 px-4 pb-4 sm:px-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {children}
        </div>
      ) : null}
    </details>
  );
}

function DebouncedInput({
  value,
  label,
  placeholder,
  className = "control-input w-full min-w-0",
  onCommit,
}: {
  value: string;
  label: string;
  placeholder?: string;
  className?: string;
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
      className={className}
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
    const next = parseColorInput(draft);
    if (next) {
      commitRef.current(mode, colorKey, next);
      setDraft(next);
      return;
    }
    setDraft(value);
  }, [colorKey, draft, mode, value]);

  useEffect(() => {
    if (draft === value || !parseColorInput(draft)) return;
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
          title={describeColor(value)}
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

function NumberControl({
  label,
  path,
  value,
  min,
  max,
  step = 1,
  resetLabel,
  onPatch,
  onReset,
}: {
  label: string;
  path: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  resetLabel: string;
  onPatch: (path: string, value: number) => void;
  onReset: (path: string) => void;
}) {
  return (
    <RowShell label={label} path={path} resetLabel={resetLabel} onReset={onReset}>
      <input
        className="control-input h-9 w-full min-w-0"
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onPatch(path, Math.min(max, Math.max(min, next)));
        }}
      />
    </RowShell>
  );
}

function SelectControl({
  label,
  path,
  value,
  options,
  resetLabel,
  onPatch,
  onReset,
  optionLabel,
}: {
  label: string;
  path: string;
  value: string;
  options: readonly string[];
  resetLabel: string;
  onPatch: (path: string, value: string) => void;
  onReset: (path: string) => void;
  optionLabel?: (value: string) => string;
}) {
  return (
    <RowShell label={label} path={path} resetLabel={resetLabel} onReset={onReset}>
      <Select
        label={label}
        options={options.map((option) => ({
          id: option,
          label: optionLabel ? optionLabel(option) : humanize(option),
        }))}
        value={value}
        onChange={(next) => onPatch(path, next)}
      />
    </RowShell>
  );
}

function ToggleControl({
  label,
  path,
  value,
  resetLabel,
  onPatch,
  onReset,
  disabled = false,
}: {
  label: string;
  path: string;
  value: boolean;
  resetLabel: string;
  onPatch: (path: string, value: boolean) => void;
  onReset: (path: string) => void;
  disabled?: boolean;
}) {
  return (
    <RowShell label={label} path={path} resetLabel={resetLabel} onReset={onReset}>
      <label className="flex min-h-9 items-center gap-2 text-xs font-medium">
        <input
          type="checkbox"
          className="size-4"
          checked={value}
          disabled={disabled}
          aria-label={label}
          onChange={(event) => onPatch(path, event.target.checked)}
        />
        {value ? "On" : "Off"}
      </label>
    </RowShell>
  );
}

export default function ThemeBuilder() {
  const t = useTranslations();
  const locale = useLocale();
  const label = useCallback((key: string) => builderLabel(locale, key), [locale]);
  const labelForPath = useCallback((path: string) => label(pathLabel(path)), [label]);

  const config = useThemeBuilderStore((state) => state.config);
  const update = useThemeBuilderStore((state) => state.update);
  const hydrate = useThemeBuilderStore((state) => state.hydrate);
  const resetField = useThemeBuilderStore((state) => state.resetField);
  const setColor = useThemeBuilderStore((state) => state.setColor);
  const setAppearance = useThemeBuilderStore((state) => state.setAppearance);
  const applyGlobalRadius = useThemeBuilderStore((state) => state.applyRadiusScale);
  const fixAllContrast = useThemeBuilderStore((state) => state.fixContrast);
  const { preference: appearancePreference } = useThemeModeAuthority();

  const [colorMode, setColorMode] = useState<ThemeMode>("light");

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (config.appearance !== appearancePreference) {
      update((current) => ({ ...current, appearance: appearancePreference }));
    }
  }, [appearancePreference, config.appearance, update]);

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

  const resetLabel = label("action.resetField");
  const numberControl = (path: string, min: number, max: number, step = 1) => (
    <NumberControl
      label={labelForPath(path)}
      path={path}
      value={Number(getThemeBuilderValue(config, path))}
      min={min}
      max={max}
      step={step}
      resetLabel={resetLabel}
      onPatch={patch}
      onReset={resetField}
    />
  );
  const selectControl = (path: string, options: readonly string[], optionLabel?: (value: string) => string) => (
    <SelectControl
      label={labelForPath(path)}
      path={path}
      value={String(getThemeBuilderValue(config, path))}
      options={options}
      optionLabel={optionLabel}
      resetLabel={resetLabel}
      onPatch={patch}
      onReset={resetField}
    />
  );
  const toggleControl = (path: string, disabled = false) => (
    <ToggleControl
      label={labelForPath(path)}
      path={path}
      value={Boolean(getThemeBuilderValue(config, path))}
      disabled={disabled}
      resetLabel={resetLabel}
      onPatch={patch}
      onReset={resetField}
    />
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
          resetLabel={resetLabel}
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
            resetLabel={resetLabel}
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
            resetLabel={resetLabel}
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
            resetLabel={resetLabel}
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
            resetLabel={resetLabel}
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
            resetLabel={resetLabel}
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
            resetLabel={resetLabel}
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
          resetLabel={resetLabel}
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

      <TokenGroup
        immediate
        title={label("section.colorsProperty")}
        description={`${t(`themeBuilder.modes.${colorMode}`)} · ${label("hint.hex")}`}
      >
        {GENERAL_COLOR_KEYS.map((key) => (
          <GlobalColorControl
            key={`${colorMode}-${key}-${config.colors[colorMode][key]}`}
            colorKey={key}
            label={label(key)}
            mode={colorMode}
            value={config.colors[colorMode][key]}
            hint={label("hint.hex")}
            resetLabel={resetLabel}
            onChange={setColor}
            onReset={resetField}
          />
        ))}
      </TokenGroup>

      {COLOR_GROUPS.map((group) => (
        <TokenGroup key={group.title} title={group.title}>
          {group.keys.map((key) => (
            <GlobalColorControl
              key={`${colorMode}-${key}-${config.colors[colorMode][key]}`}
              colorKey={key}
              label={label(key)}
              mode={colorMode}
              value={config.colors[colorMode][key]}
              hint={label("hint.hex")}
              resetLabel={resetLabel}
              onChange={setColor}
              onReset={resetField}
            />
          ))}
        </TokenGroup>
      ))}

      <TokenGroup title="Typography" description="Global text scale, weight and color tokens.">
        {selectControl("typography.headingFont", FONT_OPTIONS, (value) => builderOptionLabel(locale, value))}
        {numberControl("typography.h1", 10, 64)}
        {numberControl("typography.h2", 10, 64)}
        {numberControl("typography.h3", 10, 64)}
        {numberControl("typography.bodySize", 9, 32)}
        {numberControl("typography.smallSize", 8, 24)}
        {numberControl("typography.weight", 100, 900, 100)}
        {numberControl("typography.headingWeight", 100, 900, 100)}
        {numberControl("typography.lineHeight", 1, 2.5, 0.05)}
        {numberControl("typography.letterSpacing", -2, 4, 0.1)}
        {selectControl("typography.textTransform", TEXT_TRANSFORM_OPTIONS)}
        {selectControl("typography.headingColorKey", COLOR_KEY_OPTIONS, humanize)}
        {selectControl("typography.paragraphColorKey", COLOR_KEY_OPTIONS, humanize)}
        {numberControl("typography.linkWeight", 100, 900, 100)}
        {toggleControl("typography.linkUnderline")}
      </TokenGroup>

      <TokenGroup title="Spacing and layout" description="Page rhythm, shell structure and responsive surfaces.">
        {numberControl("layout.pagePadding", 0, 96)}
        {numberControl("layout.pagePaddingLg", 0, 128)}
        {numberControl("layout.sectionGap", 0, 96)}
        {numberControl("layout.gridGap", 0, 96)}
        {numberControl("layout.componentGap", 0, 64)}
        {numberControl("layout.contentMaxWidth", 640, 2400, 10)}
        {numberControl("layout.transitionSpeed", 0, 1000, 10)}
        {selectControl("layout.sidebarPosition", SIDEBAR_POSITION_OPTIONS)}
        {numberControl("sidebar.width", 180, 420, 4)}
        {numberControl("header.height", 40, 120, 2)}
        {toggleControl("header.sticky")}
        {selectControl("header.alignment", ["start", "center", "end"])}
        {selectControl("sectionStyle.backgroundStyle", ["surface", "card", "transparent"])}
        {selectControl("sectionStyle.align", ["left", "center", "right"])}
        {selectControl("sectionStyle.width", ["full", "contained"])}
        {toggleControl("sectionStyle.divider")}
        {toggleControl("sectionStyle.shadow")}
        {selectControl("layout.backgroundTexture", BACKGROUND_TEXTURE_OPTIONS)}
        {selectControl("layout.scrollbarStyle", SCROLLBAR_OPTIONS)}
        {selectControl("layout.hoverAnimation", HOVER_OPTIONS)}
      </TokenGroup>

      <TokenGroup title="Global design tokens" description="Radius, borders and focus behavior shared by every component.">
        <RowShell
          label={label("token.radiusScale")}
          path="designTokens.radiusScale"
          resetLabel={resetLabel}
          onReset={() => applyGlobalRadius(DEFAULT_THEME_BUILDER_CONFIG.designTokens.radiusScale)}
        >
          <Select
            label={label("token.radiusScale")}
            options={RADIUS_SCALE_OPTIONS.map((value) => ({
              id: value,
              label: builderOptionLabel(locale, value),
            }))}
            value={config.designTokens.radiusScale}
            onChange={(value) => applyGlobalRadius(value as typeof config.designTokens.radiusScale)}
          />
        </RowShell>
        {selectControl("designTokens.borderStyle", BORDER_STYLE_OPTIONS)}
        {numberControl("designTokens.focusOffset", 0, 12)}
        {numberControl("designTokens.anchorGutter", 0, 12)}
      </TokenGroup>

      <TokenGroup title="Accessibility" description="Contrast checks update the shared colors instantly.">
        {toggleControl("accessibility.autoContrast")}
        {toggleControl("accessibility.warnOnFail")}
        {selectControl("accessibility.target", WCAG_OPTIONS)}
        {toggleControl("layout.focusAccessibility")}
        {toggleControl("layout.reducedMotion")}
        <div className="theme-control-row" data-global-setting="accessibility.fixAll">
          <span className="field-label mb-0">Fix contrast</span>
          <Button type="button" size="sm" variant="secondary" onClick={() => fixAllContrast("all")}>
            Fix all colors
          </Button>
        </div>
      </TokenGroup>

      <TokenGroup title="Navigation" description="Choose which enterprise sections appear in the shell.">
        {config.navigation.map((entry, index) => (
          <div className="theme-control-row" data-global-setting={`navigation.${index}.visible`} key={entry.key}>
            <label className="flex min-w-0 items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                className="size-4"
                checked={entry.visible}
                disabled={entry.key === "settings"}
                aria-label={`${humanize(entry.key)} visible`}
                onChange={(event) => patch(`navigation.${index}.visible`, event.target.checked)}
              />
              <span className="truncate">{entry.label || humanize(entry.key)}</span>
            </label>
            <DebouncedInput
              key={`nav-label:${entry.key}:${entry.label}`}
              className="control-input mt-2 h-8 w-full min-w-0"
              value={entry.label}
              label={`${humanize(entry.key)} label`}
              placeholder="Use catalog label"
              onCommit={(value) => patch(`navigation.${index}.label`, value)}
            />
          </div>
        ))}
      </TokenGroup>

      <TokenGroup title="Custom sections" description="Internal links and copy shown in the designer shell.">
        {config.sections.map((section, index) => (
          <div className="theme-control-row col-span-full" data-global-setting={`sections.${index}.title`} key={section.id}>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <DebouncedInput
                key={`section-title:${section.id}:${section.title}`}
                value={section.title}
                label={`Section ${index + 1} title`}
                onCommit={(value) => patch(`sections.${index}.title`, value)}
              />
              <DebouncedInput
                key={`section-body:${section.id}:${section.body}`}
                value={section.body}
                label={`Section ${index + 1} body`}
                onCommit={(value) => patch(`sections.${index}.body`, value)}
              />
              <DebouncedInput
                key={`section-link-label:${section.id}:${section.linkLabel}`}
                value={section.linkLabel}
                label={`Section ${index + 1} link label`}
                onCommit={(value) => patch(`sections.${index}.linkLabel`, value)}
              />
              <DebouncedInput
                key={`section-href:${section.id}:${section.href}`}
                value={section.href}
                label={`Section ${index + 1} link URL`}
                onCommit={(value) => patch(`sections.${index}.href`, value)}
              />
              <label className="flex min-h-9 items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  className="size-4"
                  checked={section.visible}
                  aria-label={`Section ${index + 1} visible`}
                  onChange={(event) => patch(`sections.${index}.visible`, event.target.checked)}
                />
                Visible
              </label>
              <label className="flex min-h-9 items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  className="size-4"
                  checked={section.showInNav}
                  aria-label={`Section ${index + 1} in navigation`}
                  onChange={(event) => patch(`sections.${index}.showInNav`, event.target.checked)}
                />
                In navigation
              </label>
              <Button
                type="button"
                size="sm"
                variant="danger-soft"
                aria-label={`Remove section ${index + 1}`}
                onClick={() => patch("sections", config.sections.filter((item) => item.id !== section.id))}
              >
                <Trash2 size={13} aria-hidden />
                Remove
              </Button>
            </div>
          </div>
        ))}
        <div className="col-span-full">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() =>
              patch("sections", [
                ...config.sections,
                {
                  id: createSectionId(),
                  title: "",
                  body: "",
                  linkLabel: "",
                  href: "",
                  visible: true,
                  showInNav: false,
                },
              ])
            }
          >
            <Plus size={13} aria-hidden />
            Add section
          </Button>
        </div>
      </TokenGroup>
    </section>
  );
}
