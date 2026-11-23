"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  AppWindow,
  Bell,
  Compass,
  Copy,
  Heart,
  Monitor,
  MousePointerClick,
  RotateCcw,
  Search,
  Smartphone,
  Table2,
  Tablet,
  TextCursorInput,
} from "lucide-react";
import { useLocale } from "next-intl";
import {
  Accordion,
  AccordionItem,
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  CloseButton,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Pagination,
  Progress,
  ProgressBar,
  Radio,
  RadioGroup,
  Select,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SkeletonCard,
  SkeletonTable,
  SkeletonText,
  Spinner,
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
  Tag,
  TagGroup,
  TextArea,
  ToggleButton,
  Tooltip,
  useToast,
  type ToastTone,
} from "@restaurant-pos/ui";
import { builderLabel, builderOptionLabel } from "@/components/settings/themeBuilderLabels";
import {
  COMPONENTS,
  COMPONENT_CATEGORIES,
  MISSING_COMPONENTS,
  PROPERTY_SECTIONS,
  getComponentDefinition,
  type ComponentCategoryId,
  type ComponentId,
  type ComponentPropertyDefinition,
  type StudioMode,
} from "@/lib/theme/componentRegistry";
import { THEME_PRESETS, type BuiltInPresetId } from "@/lib/theme/themePresets";
import {
  getComponentPropertyValue,
  getThemePreviewAttributes,
  getThemePreviewVariables,
  hasComponentOverride,
  useThemeBuilderStore,
  type ThemeBuilderConfig,
} from "@/store/themeBuilderStore";

const CATEGORY_ICONS: Record<ComponentCategoryId, typeof MousePointerClick> = {
  actions: MousePointerClick,
  forms: TextCursorInput,
  data: Table2,
  feedback: Bell,
  overlays: AppWindow,
  navigation: Compass,
};

const DEVICES = [
  { id: "desktop", icon: Monitor, width: "100%" },
  { id: "tablet", icon: Tablet, width: 768 },
  { id: "mobile", icon: Smartphone, width: 390 },
] as const;

type DeviceKey = (typeof DEVICES)[number]["id"];
type PreviewStateSetter = (componentId: ComponentId, state: string) => void;

function previewStyle(
  config: ThemeBuilderConfig,
  mode: StudioMode,
  width: string | number
): CSSProperties {
  return {
    ...getThemePreviewVariables(config, mode),
    width,
    maxWidth: "100%",
  } as CSSProperties;
}

function labelForComponent(locale: string, id: ComponentId, fallback: string): string {
  const label = builderLabel(locale, `component.${id}`);
  return label.startsWith("component.") ? fallback : label;
}

function labelForState(locale: string, state: string): string {
  const label = builderLabel(locale, `state.${state}`);
  if (!label.startsWith("state.")) return label;
  return state.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
}

function labelForSection(locale: string, section: string): string {
  const key = section === "colors" ? "section.colorsProperty" : `section.${section}`;
  return builderLabel(locale, key);
}

function InteractiveSwitch({ state }: { state: string }) {
  const [checked, setChecked] = useState(state === "on");
  return (
    <Switch
      checked={checked}
      onCheckedChange={setChecked}
      label={checked ? "Enabled" : "Disabled"}
      disabled={state === "disabled"}
    />
  );
}

function InteractiveDropdown({ state, label }: { state: string; label: string }) {
  return (
    <Dropdown defaultOpen={state === "open"}>
      <DropdownTrigger asChild>
        <Button size="sm" variant="secondary" disabled={state === "disabled"}>
          Open menu
        </Button>
      </DropdownTrigger>
      <DropdownContent label={label}>
        <DropdownItem id="edit" selected={state === "selected"}>Edit order</DropdownItem>
        <DropdownItem id="duplicate">Duplicate</DropdownItem>
        <DropdownItem id="void" variant="danger">Void order</DropdownItem>
      </DropdownContent>
    </Dropdown>
  );
}

function ComponentPreview({
  id,
  state,
  mode,
  locale,
  onToast,
  label,
}: {
  id: ComponentId;
  state: string;
  mode: StudioMode;
  locale: string;
  onToast: (tone: ToastTone) => void;
  label: (key: string) => string;
}) {
  const suffix = mode;
  const [checked, setChecked] = useState(state === "checked");
  const [radio, setRadio] = useState("dine-in");
  const [tab, setTab] = useState("details");
  const [page, setPage] = useState(2);

  switch (id) {
    case "button":
      if (state === "hover") {
        return <Button size="sm" style={{ background: "var(--button-primary-hover-bg)" }}>Save order</Button>;
      }
      if (state === "focus") {
        return (
          <Button
            size="sm"
            style={{ outline: "2px solid var(--button-primary-focus-ring)", outlineOffset: 2 }}
          >
            Save order
          </Button>
        );
      }
      if (state === "active") {
        return <Button size="sm" style={{ background: "var(--button-primary-active-bg)" }}>Save order</Button>;
      }
      if (state === "disabled") {
        return <Button size="sm" disabled>Save order</Button>;
      }
      if (state === "loading") {
        return <Button size="sm" isPending>Saving</Button>;
      }
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">Save order</Button>
          <Button size="sm" variant="secondary">Cancel</Button>
          <Button size="sm" variant="outline"><Copy size={14} aria-hidden />Copy</Button>
          <Button size="sm" variant="ghost">Later</Button>
          <Button size="sm" variant="destructive">Delete</Button>
          <Button size="sm" isPending>Saving</Button>
          <Button size="icon-sm" aria-label="More actions"><Copy size={14} aria-hidden /></Button>
        </div>
      );
    case "buttonGroup":
      return (
        <ButtonGroup>
          <Button size="sm" variant="secondary" disabled={state === "disabled"}>Previous</Button>
          <Button size="sm" variant="secondary" disabled={state === "disabled"}>Next</Button>
          <Button size="sm" variant="secondary" isPending={state === "loading"}>Refresh</Button>
        </ButtonGroup>
      );
    case "toggleButton":
      return (
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton value="grid" icon={<Table2 size={14} aria-hidden />} defaultSelected={state === "selected"}>
            Grid
          </ToggleButton>
          <ToggleButton value="list" icon={<TextCursorInput size={14} aria-hidden />}>
            List
          </ToggleButton>
          <CloseButton label="Close preview" disabled={state === "disabled"} />
        </div>
      );
    case "input": {
      const shared = {
        id: `studio-input-${suffix}`,
        "aria-label": "Table number",
        placeholder: "Enter table number",
        className: "w-full max-w-xs",
      };
      if (state === "filled") return <Input key={`${suffix}-${state}`} {...shared} defaultValue="A12" />;
      if (state === "hover") return <Input key={`${suffix}-${state}`} {...shared} data-preview-state="hover" />;
      if (state === "focus") return <Input key={`${suffix}-${state}`} {...shared} data-preview-state="focus" className="w-full max-w-xs ring-2 ring-[var(--input-focus-border)]" />;
      if (state === "disabled") return <Input key={`${suffix}-${state}`} {...shared} disabled value="Branch 01" readOnly />;
      if (state === "readOnly") return <Input key={`${suffix}-${state}`} {...shared} value="A12" readOnly />;
      if (state === "error") {
        return (
          <Field label="Table number" htmlFor={shared.id} error={label("state.error")}>
            <Input key={`${suffix}-${state}`} {...shared} invalid defaultValue="" />
          </Field>
        );
      }
      if (state === "success") {
        return (
          <Field label="Table number" htmlFor={shared.id}>
            <Input key={`${suffix}-${state}`} {...shared} data-valid="true" defaultValue="A12" />
            <p className="mt-1 text-micro text-success">{label("state.success")}</p>
          </Field>
        );
      }
      return <Input key={`${suffix}-${state}`} {...shared} />;
    }
    case "select":
      return (
        <Select
          key={`${suffix}-${state}`}
          label="Service type"
          placeholder="Choose a service"
          options={[
            { id: "dine-in", label: "Dine in" },
            { id: "takeaway", label: "Takeaway" },
            { id: "delivery", label: "Delivery" },
          ]}
          value={state === "disabled" ? undefined : "dine-in"}
          disabled={state === "disabled"}
          error={state === "error" ? "Choose a service" : undefined}
        />
      );
    case "textarea":
      return (
        <Field label="KOT note" htmlFor={`studio-textarea-${suffix}`}>
          <TextArea
            id={`studio-textarea-${suffix}`}
            rows={3}
            placeholder="Add a kitchen note"
            disabled={state === "disabled"}
            invalid={state === "error"}
            className="w-full max-w-md"
          />
        </Field>
      );
    case "checkbox":
      return (
        <Checkbox
          label="Include garnish"
          description="Applied to every item in this order"
          checked={state === "disabled" ? false : checked}
          disabled={state === "disabled"}
          onCheckedChange={setChecked}
        />
      );
    case "switch":
      return <InteractiveSwitch state={state} />;
    case "radio":
      return (
        <RadioGroup
          name={`studio-radio-${suffix}`}
          value={radio}
          onValueChange={setRadio}
          aria-label="Order type"
        >
          <Radio label="Dine in" value="dine-in" disabled={state === "disabled"} />
          <Radio label="Takeaway" value="takeaway" disabled={state === "disabled"} />
        </RadioGroup>
      );
    case "card":
      return (
        <Card
          data-preview-state={state}
          className={`max-w-sm ${
            state === "hover"
              ? "shadow-[var(--shadow-lift-value)]"
              : state === "selected"
                ? "border-primary bg-primary-light"
                : state === "disabled"
                  ? "opacity-60"
                  : ""
          }`}
        >
          <CardHeader>
            <CardTitle>Service summary</CardTitle>
            <CardDescription>Shared card component preview</CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted">18 active orders · 6 tables occupied</CardContent>
          <CardFooter>
            <Button size="sm" variant="secondary" disabled={state === "disabled"}>View details</Button>
          </CardFooter>
        </Card>
      );
    case "table":
      if (state === "empty") {
        return <EmptyState title="No orders" description="New orders appear here as they are placed." />;
      }
      if (state === "error") {
        return <ErrorState title="Orders unavailable" description="The service could not load this list." />;
      }
      if (state === "loading") {
        return <SkeletonTable rows={3} columns={3} label="Loading orders" />;
      }
      return (
        <Table>
          <TableContent>
            <TableHeader>
              <TableRow>
                <TableColumn allowsSorting sortDirection="ascending">Order</TableColumn>
                <TableColumn>Status</TableColumn>
                <TableColumn className="text-right">Total</TableColumn>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow className={state === "hoverRow" ? "bg-[var(--table-row-hover)]" : undefined}>
                <TableCell>Order 1024</TableCell>
                <TableCell><Badge tone="warning" variant="soft">Preparing</Badge></TableCell>
                <TableCell className="text-right">₹ 480.00</TableCell>
              </TableRow>
              <TableRow
                selected={state === "selectedRow"}
                className={state === "striped" ? "bg-[var(--table-alt-row-bg)]" : undefined}
              >
                <TableCell>Order 1025</TableCell>
                <TableCell><Badge tone="success" variant="soft">Ready</Badge></TableCell>
                <TableCell className="text-right">₹ 260.00</TableCell>
              </TableRow>
            </TableBody>
          </TableContent>
        </Table>
      );
    case "badge":
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={state === "success" ? "success" : state === "warning" ? "warning" : state === "danger" ? "danger" : state === "info" ? "info" : "neutral"} variant={state === "outline" ? "outline" : "soft"}>
            {labelForState(locale, state)}
          </Badge>
          <TagGroup label={label("studio.tags")}>
            <Tag id="table-12" tone="neutral">Table 12</Tag>
          </TagGroup>
        </div>
      );
    case "avatar":
      if (state === "group") {
        return (
          <AvatarGroup
            label="Service team"
            size="sm"
            items={[
              { name: "Arjun Kumar" },
              { name: "Meena Iyer" },
              { name: "Priya Rao" },
            ]}
            max={2}
          />
        );
      }
      return <Avatar name="Arjun Kumar" size={state === "large" ? "lg" : state === "small" ? "sm" : "md"} />;
    case "pagination":
      return (
        <Pagination
          page={page}
          totalPages={5}
          onPageChange={setPage}
          disabled={state === "disabled"}
          label="Preview pages"
        />
      );
    case "progress":
      if (state === "indeterminate") return <ProgressBar isIndeterminate label="Syncing orders" />;
      return (
        <Progress
          value={state === "complete" ? 100 : 68}
          tone={state === "error" ? "danger" : "primary"}
          label="Order preparation"
        />
      );
    case "alert": {
      const tone = state === "success" ? "success" : state === "warning" ? "warning" : state === "danger" ? "danger" : "info";
      return <Alert tone={tone} title={labelForState(locale, state)} description="Shared inline feedback component." />;
    }
    case "toast":
      return (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => onToast("success")}>Test Success</Button>
            <Button size="sm" variant="secondary" onClick={() => onToast("error")}>Test Error</Button>
            <Button size="sm" variant="secondary" onClick={() => onToast("warning")}>Test Warning</Button>
            <Button size="sm" variant="secondary" onClick={() => onToast("info")}>Test Information</Button>
          </div>
          <p className="text-micro text-muted">{label("studio.toastHint")}</p>
          {state === "action" || state === "progress" ? (
            <Badge tone="info" variant="outline">{labelForState(locale, state)}</Badge>
          ) : null}
        </div>
      );
    case "skeleton":
      if (state === "card") return <SkeletonCard label="Loading card" />;
      if (state === "table") return <SkeletonTable rows={2} columns={3} label="Loading table" />;
      return <SkeletonText lines={state === "text" ? 3 : 2} label="Loading content" />;
    case "spinner":
      return <Spinner size={state === "large" ? 32 : state === "small" ? 14 : 20} label="Loading preview" />;
    case "modal":
      return (
        <Dialog>
          <DialogTrigger asChild>
            <Button size="sm">{state === "destructive" ? "Delete order" : "Open modal"}</Button>
          </DialogTrigger>
          <DialogContent closeLabel="Close modal" className={state === "fullscreen" ? "max-w-[var(--layout-studio-modal-max-width)]" : undefined}>
            <DialogHeader>
              <DialogTitle>{labelForState(locale, state)}</DialogTitle>
              <DialogDescription>This preview uses the real shared dialog component.</DialogDescription>
            </DialogHeader>
            {state === "loading" ? <div className="py-3"><Spinner label="Working" /></div> : null}
            {state === "error" ? <Alert tone="danger" title="Could not save" description="Check the connection and retry." /> : null}
            <DialogFooter>
              {state === "confirmation" || state === "destructive" ? (
                <>
                  <DialogClose asChild><Button size="sm" variant="secondary">Cancel</Button></DialogClose>
                  <DialogClose asChild>
                    <Button size="sm" variant={state === "destructive" ? "danger" : "primary"}>
                      {state === "destructive" ? "Delete" : "Confirm"}
                    </Button>
                  </DialogClose>
                </>
              ) : (
                <DialogClose asChild><Button size="sm">Close</Button></DialogClose>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      );
    case "dropdown":
      return <InteractiveDropdown state={state} label={label("component.dropdown")} />;
    case "tooltip":
      return (
        <Tooltip content="Additional order information" side="top">
          <Button size="sm" variant="secondary">Hover or focus</Button>
        </Tooltip>
      );
    case "drawer":
      return (
        <Sheet>
          <SheetTrigger asChild><Button size="sm" variant="secondary">Open drawer</Button></SheetTrigger>
          <SheetContent closeLabel="Close drawer" side="right">
            <SheetHeader>
              <SheetTitle>Order details</SheetTitle>
              <SheetDescription>Shared drawer surface with scoped tokens.</SheetDescription>
            </SheetHeader>
            <div className="px-4 py-2 text-sm text-muted">Order 1024 · 2 items · ₹ 480.00</div>
            <SheetFooter>
              <SheetClose asChild><Button size="sm">Done</Button></SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      );
    case "tabs":
      return (
        <Tabs value={tab} onValueChange={setTab} variant="primary">
          <TabsList label="Order sections">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="items" disabled={state === "disabled"}>Items</TabsTrigger>
            <TabsTrigger value="payment" disabled={state === "disabled"}>Payment</TabsTrigger>
          </TabsList>
          <TabsContent value="details" className="mt-3 text-xs text-muted">Order details content</TabsContent>
          <TabsContent value="items" className="mt-3 text-xs text-muted">Order items content</TabsContent>
          <TabsContent value="payment" className="mt-3 text-xs text-muted">Payment content</TabsContent>
        </Tabs>
      );
    case "breadcrumbs":
      return (
        <Breadcrumbs
          label="Order path"
          items={[
            { label: "Orders" },
            { label: "Order 1024" },
            { label: "Details" },
          ]}
        />
      );
    default:
      return <p className="text-xs text-muted">Preview unavailable.</p>;
  }
}

/**
 * Text editor for non-swatch colour values. The caller keys this child by the
 * store value, so external resets remount it instead of synchronising draft
 * state in an effect.
 */
function ColorTextInput({
  value,
  label,
  onChange,
}: {
  value: unknown;
  label: string;
  onChange: (value: string) => void;
}) {
  const text = String(value);
  const [draft, setDraft] = useState(text);
  const commitRef = useRef(onChange);

  useEffect(() => {
    commitRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (draft === text) return;
    if (!/^#[0-9a-f]{6}$/i.test(draft) && draft !== "transparent") return;
    const timer = window.setTimeout(() => commitRef.current(draft), 180);
    return () => window.clearTimeout(timer);
  }, [draft, text]);

  return (
    <input
      type="text"
      className="control-input mt-1 w-full min-w-0"
      aria-label={label}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        if (/^#[0-9a-f]{6}$/i.test(draft) || draft === "transparent") {
          onChange(draft);
        } else {
          setDraft(text);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
    />
  );
}

function PropertyControl({
  componentId,
  property,
  mode,
  config,
  locale,
  label,
  onChange,
  onReset,
}: {
  componentId: ComponentId;
  property: ComponentPropertyDefinition;
  mode: StudioMode;
  config: ThemeBuilderConfig;
  locale: string;
  label: (key: string) => string;
  onChange: (value: string | number | boolean) => void;
  onReset: () => void;
}) {
  const value = getComponentPropertyValue(config, componentId, mode, property.key) ?? property.defaultValue;
  const overridden = hasComponentOverride(config, componentId, mode, property.key);

  const reset = (
    <button
      type="button"
      className="theme-reset-button"
      aria-label={`${label("studio.resetProperty")}: ${property.label}`}
      title={property.cssVar ?? property.attribute ?? property.key}
      onClick={onReset}
    >
      <RotateCcw size={12} aria-hidden />
    </button>
  );

  return (
    <div className="theme-control-row" data-overridden={overridden ? "true" : undefined}>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <span className="min-w-0 truncate text-xs font-medium text-muted" title={property.label}>
          {property.label}
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          {overridden ? <Badge tone="info" variant="dot">{label("studio.override")}</Badge> : null}
          {reset}
        </div>
      </div>
      {property.type === "color" ? (
        typeof value === "string" && value.startsWith("#") ? (
          <input
            type="color"
            className="theme-swatch mt-1 h-8 w-full"
            aria-label={property.label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
        ) : (
          <ColorTextInput
            key={String(value)}
            value={value}
            label={property.label}
            onChange={(next) => onChange(next)}
          />
        )
      ) : property.type === "number" ? (
        <>
          <input
            type="range"
            className="theme-range-input mt-1 w-full accent-primary"
            min={property.min ?? 0}
            max={property.max ?? 100}
            step={property.step ?? 1}
            value={Number(value)}
            aria-label={property.label}
            onChange={(event) => onChange(Number(event.target.value))}
          />
          <span className="font-mono text-micro text-muted">
            {String(value)}{property.unit ?? ""}
          </span>
        </>
      ) : property.type === "boolean" ? (
        <Switch
          checked={Boolean(value)}
          label={property.label}
          onCheckedChange={(checked) => onChange(checked)}
        />
      ) : (
        <Select
          label={property.label}
          options={(property.options ?? []).map((option) => ({
            id: option.value,
            label: builderOptionLabel(locale, option.value) === option.value
              ? option.label
              : builderOptionLabel(locale, option.value),
          }))}
          value={String(value)}
          onChange={(next) => onChange(next)}
        />
      )}
    </div>
  );
}

export default function ThemeDesignerStudio() {
  const locale = useLocale();
  const label = (key: string) => builderLabel(locale, key);
  const config = useThemeBuilderStore((state) => state.config);
  const setComponentProperty = useThemeBuilderStore((state) => state.setComponentProperty);
  const resetComponentProperty = useThemeBuilderStore((state) => state.resetComponentProperty);
  const resetComponent = useThemeBuilderStore((state) => state.resetComponent);
  const copyComponentMode = useThemeBuilderStore((state) => state.copyComponentMode);
  const applyPreset = useThemeBuilderStore((state) => state.applyPreset);
  const { toast } = useToast();

  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<ComponentId>("button");
  const [recentIds, setRecentIds] = useState<ComponentId[]>([]);
  const [favorites, setFavorites] = useState<ComponentId[]>([]);
  const [expandedCategories, setExpandedCategories] = useState<ComponentCategoryId[]>(
    COMPONENT_CATEGORIES.map((category) => category.id)
  );
  const [stateByComponent, setStateByComponent] = useState<Record<string, string>>({});
  const [device, setDevice] = useState<DeviceKey>("desktop");
  const [editMode, setEditMode] = useState<StudioMode>("light");
  const [expandedSections, setExpandedSections] = useState<string[]>(["appearance", "colors", "dimensions"]);
  const [presetId, setPresetId] = useState<BuiltInPresetId>("custom-theme");

  const definition = getComponentDefinition(selectedId);
  const selectedState = stateByComponent[selectedId] ?? definition.states[0] ?? "default";
  const activeWidth = DEVICES.find((item) => item.id === device)?.width ?? "100%";

  const grouped = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return COMPONENT_CATEGORIES.map((category) => ({
      ...category,
      components: COMPONENTS.filter(
        (component) =>
          component.category === category.id &&
          (!needle ||
            component.label.toLowerCase().includes(needle) ||
            component.description.toLowerCase().includes(needle) ||
            component.id.includes(needle))
      ),
    })).filter((category) => category.components.length > 0);
  }, [query]);

  const sections = useMemo(() => {
    return PROPERTY_SECTIONS.map((section) => ({
      ...section,
      properties: definition.properties.filter((property) => property.section === section.id),
    })).filter((section) => section.properties.length > 0);
  }, [definition]);

  const selectComponent = (id: ComponentId) => {
    setSelectedId(id);
    setRecentIds((current) => [id, ...current.filter((entry) => entry !== id)].slice(0, 5));
    setStateByComponent((current) => ({ ...current, [id]: getComponentDefinition(id).states[0] ?? "default" }));
  };

  const setState: PreviewStateSetter = (componentId, state) =>
    setStateByComponent((current) => ({ ...current, [componentId]: state }));

  const sendToast = (tone: ToastTone) => {
    const duration = Number(getComponentPropertyValue(config, "toast", editMode, "duration") ?? 5000);
    toast({
      title: `Test ${tone === "info" ? "Information" : tone.charAt(0).toUpperCase() + tone.slice(1)}`,
      description: "Triggered from the shared Component Preview Studio.",
      tone,
      duration,
      actionLabel: getComponentPropertyValue(config, "toast", editMode, "action") ? "Undo" : undefined,
      onAction: () => undefined,
      showClose: Boolean(getComponentPropertyValue(config, "toast", editMode, "closeButton") ?? true),
      showProgress: Boolean(getComponentPropertyValue(config, "toast", editMode, "progress") ?? true),
    });
  };

  return (
    <section className="panel overflow-hidden" aria-label={label("studio.title")}>
      <div className="panel-header flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="section-title">{label("studio.title")}</h2>
          <p className="field-help mt-0.5">{label("studio.description")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral" variant="outline">{COMPONENTS.length}</Badge>
          <Select
            options={THEME_PRESETS.map((preset) => ({ id: preset.id, label: preset.name }))}
            value={presetId}
            onChange={(value) => {
              setPresetId(value as BuiltInPresetId);
              applyPreset(value as BuiltInPresetId);
            }}
          />
        </div>
      </div>

      <div className="grid min-w-0 gap-3 border-t border-line p-3 xl:grid-cols-[var(--layout-studio-categories-width)_minmax(0,1fr)_var(--layout-studio-settings-width)]">
        <aside className="theme-control-grid min-w-0" aria-label={label("studio.explorer")}>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              className="control-input w-full min-w-0 pl-9"
              value={query}
              placeholder={label("studio.search")}
              aria-label={label("studio.search")}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          {recentIds.length > 0 ? (
            <div>
              <p className="field-label mb-1">{label("studio.recent")}</p>
              <div className="flex flex-wrap gap-1">
                {recentIds.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="chip"
                    aria-pressed={selectedId === id}
                    onClick={() => selectComponent(id)}
                  >
                    {labelForComponent(locale, id, getComponentDefinition(id).label)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {favorites.length > 0 ? (
            <div>
              <p className="field-label mb-1">{label("studio.favorites")}</p>
              <div className="flex flex-wrap gap-1">
                {favorites.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="chip"
                    aria-pressed={selectedId === id}
                    onClick={() => selectComponent(id)}
                  >
                    {labelForComponent(locale, id, getComponentDefinition(id).label)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-1.5">
            {grouped.map((category) => {
              const Icon = CATEGORY_ICONS[category.id];
              const open = expandedCategories.includes(category.id);
              return (
                <div key={category.id} className="min-w-0 rounded-[var(--radius-md)] border border-line">
                  <button
                    type="button"
                    className="flex min-h-9 w-full items-center gap-2 px-2 text-left text-xs font-semibold"
                    aria-expanded={open}
                    onClick={() =>
                      setExpandedCategories((current) =>
                        open ? current.filter((entry) => entry !== category.id) : [...current, category.id]
                      )
                    }
                  >
                    <Icon size={14} aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{builderLabel(locale, `component.${category.id}`).startsWith("component.") ? category.label : builderLabel(locale, `component.${category.id}`)}</span>
                    <Badge tone="neutral" variant="outline">{category.components.length}</Badge>
                  </button>
                  {open ? (
                    <div className="space-y-0.5 border-t border-line p-1">
                      {category.components.map((component) => (
                        <div key={component.id} className="flex min-w-0 items-center gap-1">
                          <button
                            type="button"
                            aria-current={selectedId === component.id ? "true" : undefined}
                            aria-pressed={selectedId === component.id}
                            className={`min-h-8 min-w-0 flex-1 truncate rounded-[var(--radius-sm)] px-2 text-left text-xs ${
                              selectedId === component.id
                                ? "bg-primary-light font-semibold text-primary"
                                : "text-muted hover:bg-surface hover:text-foreground"
                            }`}
                            onClick={() => selectComponent(component.id)}
                            title={component.description}
                          >
                            {labelForComponent(locale, component.id, component.label)}
                          </button>
                          <button
                            type="button"
                            className="theme-reset-button"
                            aria-label={`${label("studio.favorites")}: ${component.label}`}
                            aria-pressed={favorites.includes(component.id)}
                            onClick={() =>
                              setFavorites((current) =>
                                current.includes(component.id)
                                  ? current.filter((entry) => entry !== component.id)
                                  : [...current, component.id]
                              )
                            }
                          >
                            <Heart
                              size={12}
                              aria-hidden
                              fill={favorites.includes(component.id) ? "currentColor" : "none"}
                            />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <details className="rounded-[var(--radius-md)] border border-dashed border-line p-2">
            <summary className="cursor-pointer text-xs font-semibold text-muted">
              {label("studio.unavailable")} ({MISSING_COMPONENTS.length})
            </summary>
            <ul className="mt-2 space-y-1">
              {MISSING_COMPONENTS.map((item) => (
                <li key={item.name} className="text-micro text-muted">
                  <span className="font-medium text-foreground">{item.name}</span> — {item.status}
                </li>
              ))}
            </ul>
          </details>
        </aside>

        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="field-label">{label("studio.preview")}</p>
              <p className="text-micro text-muted">{definition.description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="theme-mode-switch" role="group" aria-label={label("studio.device")}>
                {DEVICES.map(({ id, icon: Icon, width }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={device === id}
                    title={`${width}`}
                    onClick={() => setDevice(id)}
                  >
                    <Icon size={13} aria-hidden />
                    <span className="sr-only">{builderOptionLabel(locale, id)}</span>
                  </button>
                ))}
              </div>
              <Select
                label={label("studio.states")}
                options={definition.states.map((state) => ({
                  id: state,
                  label: labelForState(locale, state),
                }))}
                value={selectedState}
                onChange={(value) => setState(selectedId, value)}
              />
            </div>
          </div>

          <div className="grid min-w-0 gap-3 2xl:grid-cols-2">
            {(["light", "dark"] as StudioMode[]).map((mode) => {
              const attributes = getThemePreviewAttributes(config, mode);
              return (
                <div key={mode} className="min-w-0">
                  <p className="mb-1 text-micro font-semibold uppercase tracking-wide text-muted">
                    {label(`studio.${mode}`)}
                  </p>
                  <div
                    {...attributes}
                    data-theme={mode}
                    data-studio-preview={mode}
                    className="min-w-0 overflow-x-auto rounded-[var(--radius-lg)] border border-line bg-[var(--background)] p-3 text-[var(--foreground)]"
                    style={previewStyle(config, mode, activeWidth)}
                  >
                    <div className="min-w-0">
                      <ComponentPreview
                        id={selectedId}
                        state={selectedState}
                        mode={mode}
                        locale={locale}
                        onToast={sendToast}
                        label={label}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="theme-control-grid min-w-0" aria-label={label("studio.settings")}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="field-label">{label("studio.settings")}</p>
              <p className="text-micro text-muted">{labelForComponent(locale, selectedId, definition.label)}</p>
            </div>
            <button
              type="button"
              className="theme-reset-button"
              aria-label={label("studio.resetComponent")}
              title={label("studio.resetComponent")}
              onClick={() => resetComponent(selectedId)}
            >
              <RotateCcw size={13} aria-hidden />
            </button>
          </div>

          <div className="theme-mode-switch" role="group" aria-label={label("studio.editMode")}>
            {(["light", "dark"] as StudioMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={editMode === mode}
                onClick={() => setEditMode(mode)}
              >
                {builderOptionLabel(locale, mode)}
              </button>
            ))}
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => copyComponentMode(selectedId, editMode, editMode === "light" ? "dark" : "light")}
          >
            <Copy size={13} aria-hidden />
            {label("studio.copyMode")}
          </Button>

          <Accordion
            expandedKeys={expandedSections}
            onExpandedChange={(keys) => setExpandedSections([...keys])}
            selectionMode="multiple"
          >
            {sections.map((section) => (
              <AccordionItem key={section.id} value={section.id} title={labelForSection(locale, section.id)}>
                <div className="theme-control-grid">
                  {section.properties.map((property) => (
                    <PropertyControl
                      key={`${selectedId}-${editMode}-${property.key}`}
                      componentId={selectedId}
                      property={property}
                      mode={editMode}
                      config={config}
                      locale={locale}
                      label={label}
                      onChange={(value) => setComponentProperty(selectedId, property.key, editMode, value)}
                      onReset={() => resetComponentProperty(selectedId, property.key, editMode)}
                    />
                  ))}
                </div>
              </AccordionItem>
            ))}
          </Accordion>
        </aside>
      </div>
    </section>
  );
}
