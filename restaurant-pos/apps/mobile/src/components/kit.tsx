/**
 * Local, token-based primitives that complement `ui.tsx`.
 * Everything here is implemented with React Native core + existing workspace
 * packages only. No gradients, blur, heavy shadows or decorative shapes.
 */
import {
  Children,
  useCallback,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Locale } from "@restaurant-pos/configuration";
import { formatNumber } from "@restaurant-pos/shared";
import { formatMoney, formatQuantity } from "@/lib/money";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { Dropdown, type DropdownItem } from "./Dropdown";

/** Turns a #RRGGBB theme token into a translucent surface for soft tones. */
function withAlpha(color: string, opacity: number): string {
  const hex = color.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return color;
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function initialsFor(name?: string): string {
  if (!name?.trim()) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/* -------------------------------------------------------------------------- */
/* Buttons                                                                     */
/* -------------------------------------------------------------------------- */

export interface CloseButtonProps {
  onPress: () => void;
  accessibilityLabel?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Compact icon-only dismiss control with pressed, focus and disabled states. */
export function CloseButton({
  onPress,
  accessibilityLabel,
  size = "md",
  disabled = false,
  style,
  testID,
}: CloseButtonProps) {
  const { colors, radii } = useAppTheme();
  const t = useT();
  const [focused, setFocused] = useState(false);
  const dimension = size === "sm" ? 32 : 40;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      focusable={!disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      hitSlop={8}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? t("a11y.close")}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        closeStyles.base,
        {
          width: dimension,
          height: dimension,
          borderRadius: radii.sm,
          borderColor: focused ? colors.ring : "transparent",
          backgroundColor: pressed && !disabled ? colors.secondary : "transparent",
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
    >
      <Text style={[closeStyles.glyph, { color: colors.mutedForeground }]}>
        ×
      </Text>
    </Pressable>
  );
}

const closeStyles = StyleSheet.create({
  base: { alignItems: "center", justifyContent: "center", borderWidth: 1 },
  glyph: { fontSize: 22, lineHeight: 24, fontWeight: "400" },
});

export interface LinkButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
}

/** Low-emphasis text action. Acts as a link semantically, never as a container. */
export function LinkButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  icon,
  iconPosition = "start",
  accessibilityLabel,
  style,
  textStyle,
  testID,
}: LinkButtonProps) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const inactive = disabled || loading;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={inactive}
      focusable={!inactive}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessible
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        linkStyles.base,
        { opacity: inactive ? 0.45 : pressed ? 0.7 : 1 },
        style,
      ]}
    >
      {loading ? <Text style={[linkStyles.text, { color: colors.primary }, textStyle]}>…</Text> : null}
      {!loading && iconPosition === "start" ? icon : null}
      <Text
        style={[
          linkStyles.text,
          {
            color: colors.primary,
            textDecorationLine: focused ? "underline" : "none",
          },
          textStyle,
        ]}
      >
        {label}
      </Text>
      {!loading && iconPosition === "end" ? icon : null}
    </Pressable>
  );
}

const linkStyles = StyleSheet.create({
  base: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, alignSelf: "flex-start" },
  text: { fontSize: 13, fontWeight: "600" },
});

/* -------------------------------------------------------------------------- */
/* Forms                                                                       */
/* -------------------------------------------------------------------------- */

export interface LabelProps {
  children: ReactNode;
  required?: boolean;
  style?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

export function Label({ children, required = false, style, accessibilityLabel }: LabelProps) {
  const { colors } = useAppTheme();
  return (
    <Text
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      style={[formStyles.label, { color: colors.foreground }, style]}
    >
      {children}
      {required ? <Text style={{ color: colors.destructive }}> *</Text> : null}
    </Text>
  );
}

export interface DescriptionProps {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
}

export function Description({ children, style }: DescriptionProps) {
  const { colors } = useAppTheme();
  return <Text style={[formStyles.help, { color: colors.mutedForeground }, style]}>{children}</Text>;
}

export interface FieldErrorProps {
  children?: ReactNode;
  message?: string;
  style?: StyleProp<TextStyle>;
}

export function FieldError({ children, message, style }: FieldErrorProps) {
  const { colors } = useAppTheme();
  return (
    <Text
      accessible
      accessibilityRole="alert"
      style={[formStyles.help, { color: colors.destructive }, style]}
    >
      {children ?? message}
    </Text>
  );
}

export interface ControlFieldProps {
  children: ReactNode;
  label?: ReactNode;
  description?: ReactNode;
  error?: string | null;
  required?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/** Field shell that owns the label/help/error slots without changing the control. */
export function ControlField({
  children,
  label,
  description,
  error,
  required = false,
  style,
  accessibilityLabel,
}: ControlFieldProps) {
  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      style={[formStyles.field, style]}
    >
      {label ? <Label required={required}>{label}</Label> : null}
      {children}
      {error ? (
        <FieldError>{error}</FieldError>
      ) : description ? (
        <Description>{description}</Description>
      ) : null}
    </View>
  );
}

const formStyles = StyleSheet.create({
  field: { marginBottom: 12, gap: 6 },
  label: { fontSize: 12, fontWeight: "600" },
  help: { fontSize: 12, lineHeight: 16 },
});

export interface InputGroupProps {
  children: ReactNode;
  orientation?: "horizontal" | "vertical";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Visually joins inputs and addons into one bordered control. */
export function InputGroup({
  children,
  orientation = "horizontal",
  disabled = false,
  style,
}: InputGroupProps) {
  const { colors, radii } = useAppTheme();
  return (
    <View
      style={[
        inputGroupStyles.base,
        orientation === "horizontal" ? inputGroupStyles.horizontal : inputGroupStyles.vertical,
        {
          borderColor: colors.border,
          borderRadius: radii.md,
          backgroundColor: colors.card,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const inputGroupStyles = StyleSheet.create({
  base: { borderWidth: 1, overflow: "hidden" },
  horizontal: { flexDirection: "row", alignItems: "center" },
  vertical: { flexDirection: "column" },
});

export interface InputOTPProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  numeric?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  onComplete?: (value: string) => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Single hidden native input behind tappable, individually labelled cells. */
export function InputOTP({
  value,
  onChange,
  length = 6,
  numeric = true,
  disabled = false,
  invalid = false,
  autoFocus = false,
  onComplete,
  accessibilityLabel,
  style,
}: InputOTPProps) {
  const { colors, radii } = useAppTheme();
  const t = useT();
  const resolvedLabel = accessibilityLabel ?? t("a11y.verificationCode");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const cells = Array.from({ length }, (_, index) => value[index] ?? "");
  const activeIndex = Math.min(value.length, length - 1);

  function handleChange(text: string) {
    const cleaned = numeric ? text.replace(/[^0-9]/g, "") : text;
    const next = cleaned.slice(0, length);
    onChange(next);
    if (next.length === length) onComplete?.(next);
  }

  return (
    <View
      style={[otpStyles.row, style]}
      accessible
      accessibilityRole="group"
      accessibilityLabel={resolvedLabel}
    >
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus={autoFocus}
        editable={!disabled}
        maxLength={length}
        keyboardType={numeric ? "numeric" : "default"}
        caretHidden
        accessibilityLabel={resolvedLabel}
        style={otpStyles.hiddenInput}
      />
      {cells.map((character, index) => {
        const active = focused && index === activeIndex;
        return (
          <Pressable
            key={index}
            onPress={() => {
              if (!disabled) inputRef.current?.focus();
            }}
            disabled={disabled}
            focusable={!disabled}
            accessibilityRole="textbox"
            accessibilityLabel={t("a11y.digit", { index: index + 1, total: length })}
            accessibilityState={{ disabled, selected: active }}
            style={({ pressed }) => [
              otpStyles.cell,
              {
                borderColor: invalid
                  ? colors.destructive
                  : active
                    ? colors.ring
                    : colors.border,
                backgroundColor: colors.card,
                borderRadius: radii.sm,
                borderWidth: active || invalid ? 2 : 1,
                opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text style={{ color: colors.foreground, fontSize: 18, fontWeight: "600" }}>
              {character ? (numeric ? "•" : character) : ""}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const otpStyles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  cell: {
    width: 44,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  hiddenInput: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
  },
});

export interface RadioOption {
  label: string;
  value: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  options: RadioOption[];
  value: string | null;
  onValueChange: (value: string) => void;
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  orientation?: "vertical" | "horizontal";
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function RadioGroup({
  options,
  value,
  onValueChange,
  label,
  description,
  disabled = false,
  orientation = "vertical",
  accessibilityLabel,
  style,
}: RadioGroupProps) {
  const { colors, radii } = useAppTheme();
  const [focusedValue, setFocusedValue] = useState<string | null>(null);

  return (
    <View
      style={[formStyles.field, style]}
      accessible
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel ?? (typeof label === "string" ? label : undefined)}
    >
      {label ? <Label>{label}</Label> : null}
      {description ? <Description>{description}</Description> : null}
      <View
        style={[
          radioStyles.options,
          orientation === "horizontal" ? radioStyles.horizontal : radioStyles.vertical,
        ]}
      >
        {options.map((option) => {
          const checked = option.value === value;
          const inactive = disabled || Boolean(option.disabled);
          const focused = focusedValue === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => {
                if (!inactive) onValueChange(option.value);
              }}
              disabled={inactive}
              focusable={!inactive}
              onFocus={() => setFocusedValue(option.value)}
              onBlur={() =>
                setFocusedValue((current) => (current === option.value ? null : current))
              }
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked, disabled: inactive }}
              style={({ pressed }) => [
                radioStyles.option,
                { opacity: inactive ? 0.5 : pressed ? 0.8 : 1 },
              ]}
            >
              <View
                style={[
                  radioStyles.circle,
                  {
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    borderWidth: focused ? 2 : 1,
                    borderColor: checked
                      ? colors.primary
                      : focused
                        ? colors.ring
                        : colors.border,
                  },
                ]}
              >
                {checked ? (
                  <View
                    style={[
                      radioStyles.dot,
                      { backgroundColor: colors.primary, borderRadius: radii.sm },
                    ]}
                  />
                ) : null}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: colors.foreground, fontSize: 14 }}>{option.label}</Text>
                {option.description ? (
                  <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
                    {option.description}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const radioStyles = StyleSheet.create({
  options: { gap: 10 },
  vertical: { flexDirection: "column" },
  horizontal: { flexDirection: "row", flexWrap: "wrap" },
  option: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  circle: { alignItems: "center", justifyContent: "center" },
  dot: { width: 10, height: 10 },
});

export interface SelectOption<T extends string = string> {
  label: string;
  value: T;
  description?: string;
  disabled?: boolean;
  icon?: ReactNode;
}

export interface SelectProps<T extends string = string> {
  options: SelectOption<T>[];
  value: T | null | undefined;
  onValueChange: (value: T) => void;
  label?: string;
  placeholder?: string;
  description?: string;
  error?: string | null;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  triggerStyle?: StyleProp<ViewStyle>;
  menuStyle?: StyleProp<ViewStyle>;
}

/** Single-choice field built on the existing accessible Dropdown menu. */
export function Select<T extends string = string>({
  options,
  value,
  onValueChange,
  label,
  placeholder,
  description,
  error,
  disabled = false,
  accessibilityLabel,
  style,
  triggerStyle,
  menuStyle,
}: SelectProps<T>) {
  const t = useT();
  const resolvedPlaceholder = placeholder ?? t("a11y.select");
  const selected = options.find((option) => option.value === value);
  const items: DropdownItem[] = options.map((option) => ({
    key: option.value,
    label: option.label,
    description: option.description,
    icon: option.icon,
    disabled: option.disabled,
    selected: option.value === value,
    onPress: () => onValueChange(option.value),
  }));

  return (
    <View style={style}>
      <Dropdown
        label={label ?? ""}
        valueLabel={selected?.label ?? resolvedPlaceholder}
        items={items}
        disabled={disabled}
        accessibilityLabel={accessibilityLabel ?? label ?? resolvedPlaceholder}
        menuStyle={menuStyle}
        triggerStyle={triggerStyle}
      />
      {error ? (
        <FieldError>{error}</FieldError>
      ) : description ? (
        <Description>{description}</Description>
      ) : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Navigation                                                                  */
/* -------------------------------------------------------------------------- */

export interface AccordionItem {
  value: string;
  title: ReactNode;
  children: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface AccordionProps {
  items: AccordionItem[];
  multiple?: boolean;
  defaultOpenValues?: string[];
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Accordion({
  items,
  multiple = false,
  defaultOpenValues = [],
  accessibilityLabel,
  style,
}: AccordionProps) {
  const { colors, radii } = useAppTheme();
  const t = useT();
  const [openValues, setOpenValues] = useState<string[]>(defaultOpenValues);
  const [focusedValue, setFocusedValue] = useState<string | null>(null);

  function toggle(value: string) {
    setOpenValues((current) => {
      const open = current.includes(value);
      if (multiple) return open ? current.filter((entry) => entry !== value) : [...current, value];
      return open ? [] : [value];
    });
  }

  return (
    <View
      style={style}
      accessible
      accessibilityRole="list"
      accessibilityLabel={accessibilityLabel ?? t("a11y.accordion")}
    >
      {items.map((item) => {
        const open = openValues.includes(item.value);
        const focused = focusedValue === item.value;
        return (
          <View
            key={item.value}
            style={[
              accordionStyles.item,
              {
                borderBottomColor: colors.border,
                borderRadius: focused ? radii.sm : 0,
              },
            ]}
          >
            <Pressable
              onPress={() => {
                if (!item.disabled) toggle(item.value);
              }}
              disabled={item.disabled}
              focusable={!item.disabled}
              onFocus={() => setFocusedValue(item.value)}
              onBlur={() =>
                setFocusedValue((current) => (current === item.value ? null : current))
              }
              accessible
              accessibilityRole="button"
              accessibilityLabel={typeof item.title === "string" ? item.title : item.value}
              accessibilityState={{ expanded: open, disabled: Boolean(item.disabled) }}
              style={({ pressed }) => [
                accordionStyles.header,
                { opacity: item.disabled ? 0.5 : pressed ? 0.8 : 1 },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                {typeof item.title === "string" ? (
                  <Text style={{ color: colors.foreground, fontSize: 14, fontWeight: "600" }}>
                    {item.title}
                  </Text>
                ) : (
                  item.title
                )}
                {item.description ? (
                  typeof item.description === "string" ? (
                    <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
                      {item.description}
                    </Text>
                  ) : (
                    item.description
                  )
                ) : null}
              </View>
              <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>
                {open ? "▴" : "▾"}
              </Text>
            </Pressable>
            {open ? <View style={accordionStyles.content}>{item.children}</View> : null}
          </View>
        );
      })}
    </View>
  );
}

const accordionStyles = StyleSheet.create({
  item: { borderBottomWidth: 1, paddingVertical: 4 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 44,
  },
  content: { paddingBottom: 10, paddingRight: 8 },
});

export interface ListGroupProps {
  children: ReactNode;
  label?: string;
  style?: StyleProp<ViewStyle>;
}

export function ListGroup({ children, label, style }: ListGroupProps) {
  const { colors, radii } = useAppTheme();
  const entries = Children.toArray(children);
  return (
    <View style={style}>
      {label ? <Label style={{ marginBottom: 6 }}>{label}</Label> : null}
      <View
        style={[
          listStyles.group,
          { borderColor: colors.border, borderRadius: radii.md, backgroundColor: colors.card },
        ]}
        accessible
        accessibilityRole="list"
      >
        {entries.map((entry, index) => (
          <View key={index}>
            {index > 0 ? (
              <View style={[listStyles.separator, { backgroundColor: colors.border }]} />
            ) : null}
            {entry}
          </View>
        ))}
      </View>
    </View>
  );
}

const listStyles = StyleSheet.create({
  group: { borderWidth: 1, overflow: "hidden" },
  separator: { height: 1, marginHorizontal: 12 },
});

export interface ListItemProps {
  title: ReactNode;
  description?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  selected?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function ListItem({
  title,
  description,
  trailing,
  onPress,
  selected = false,
  disabled = false,
  accessibilityLabel,
  style,
}: ListItemProps) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const content = (
    <>
      <View style={{ flex: 1, gap: 2 }}>
        {typeof title === "string" ? (
          <Text style={{ color: colors.foreground, fontSize: 14, fontWeight: "600" }}>
            {title}
          </Text>
        ) : (
          title
        )}
        {description ? (
          typeof description === "string" ? (
            <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{description}</Text>
          ) : (
            description
          )
        ) : null}
      </View>
      {trailing}
    </>
  );

  if (!onPress) {
    return (
      <View
        style={[
          listItemStyles.item,
          { backgroundColor: selected ? colors.accent : "transparent", opacity: disabled ? 0.5 : 1 },
          style,
        ]}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      focusable={!disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (typeof title === "string" ? title : undefined)}
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [
        listItemStyles.item,
        {
          backgroundColor: focused ? colors.accent : selected ? withAlpha(colors.primary, 0.08) : "transparent",
          borderLeftColor: focused ? colors.ring : "transparent",
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {content}
    </Pressable>
  );
}

const listItemStyles = StyleSheet.create({
  item: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderLeftWidth: 2,
  },
});

/** Minimum accessible touch target shared by both stepper buttons. */
export const STEPPER_TOUCH_TARGET = 44;

export interface StepperProps {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  accessibilityLabel?: string;
  decreaseLabel?: string;
  increaseLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Accessible quantity stepper with explicit decrement/increment controls. */
export function Stepper({
  value,
  onValueChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  label,
  disabled = false,
  size = "md",
  accessibilityLabel,
  decreaseLabel,
  increaseLabel,
  style,
}: StepperProps) {
  const { colors, radii } = useAppTheme();
  const { locale } = useLocale();
  const t = useT();
  const resolvedDecreaseLabel = decreaseLabel ?? t("a11y.decreaseQuantity");
  const resolvedIncreaseLabel = increaseLabel ?? t("a11y.increaseQuantity");
  const [focusedButton, setFocusedButton] = useState<"decrease" | "increase" | null>(null);
  const buttonSize = STEPPER_TOUCH_TARGET;
  const canDecrease = !disabled && value - step >= min;
  const canIncrease = !disabled && value + step <= max;
  const formattedValue = formatQuantity(value, locale);

  function change(delta: number) {
    if (disabled) return;
    const next = Math.max(min, Math.min(max, value + delta));
    if (next !== value) onValueChange(next);
  }

  function renderButton(
    key: "decrease" | "increase",
    glyph: string,
    enabled: boolean,
    delta: number,
    buttonLabel: string,
  ) {
    return (
      <Pressable
        key={key}
        onPress={() => change(delta)}
        disabled={!enabled}
        focusable={enabled}
        onFocus={() => setFocusedButton(key)}
        onBlur={() => setFocusedButton((current) => (current === key ? null : current))}
        hitSlop={12}
        accessible
        accessibilityRole="button"
        accessibilityLabel={buttonLabel}
        accessibilityState={{ disabled: !enabled }}
        style={({ pressed }) => [
          stepperStyles.button,
          {
            width: buttonSize,
            height: buttonSize,
            borderRadius: radii.sm,
            borderColor: focusedButton === key ? colors.ring : colors.border,
            backgroundColor: pressed && enabled ? colors.secondary : colors.card,
            opacity: enabled ? 1 : 0.4,
          },
        ]}
      >
        <Text style={{ color: colors.primary, fontSize: size === "sm" ? 18 : 21, lineHeight: size === "sm" ? 20 : 24 }}>
          {glyph}
        </Text>
      </Pressable>
    );
  }

  return (
    <View
      style={[stepperStyles.row, style]}
      accessible
      accessibilityRole="group"
      accessibilityLabel={accessibilityLabel ?? label}
    >
      {renderButton("decrease", "−", canDecrease, -step, resolvedDecreaseLabel)}
      <Text
        accessible
        accessibilityRole="text"
        accessibilityLabel={`${label ?? t("a11y.value")}: ${formattedValue}`}
        style={[stepperStyles.value, { color: colors.foreground, minWidth: buttonSize, fontSize: size === "sm" ? 14 : 16 }]}
      >
        {formattedValue}
      </Text>
      {renderButton("increase", "+", canIncrease, step, resolvedIncreaseLabel)}
    </View>
  );
}

const stepperStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start" },
  button: { alignItems: "center", justifyContent: "center", borderWidth: 1 },
  value: { textAlign: "center", fontWeight: "600" },
});

/* -------------------------------------------------------------------------- */
/* Overlays                                                                    */
/* -------------------------------------------------------------------------- */

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: ReactNode;
  children?: ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  /**
   * Set to false when the children own their scrolling (e.g. a FlatList), so
   * the sheet does not wrap a virtualized list in an unbounded ScrollView.
   */
  scroll?: boolean;
}

export function BottomSheet({
  visible,
  onClose,
  title,
  children,
  accessibilityLabel,
  style,
  contentStyle,
  scroll = true,
}: BottomSheetProps) {
  const { colors, radii } = useAppTheme();
  const t = useT();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      presentationStyle="overFullScreen"
      onRequestClose={onClose}
    >
      <View style={overlayStyles.fill}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t("a11y.closeSheet")}
        />
        <View
          accessible
          accessibilityViewIsModal
          accessibilityRole="dialog"
          accessibilityLabel={accessibilityLabel ?? (typeof title === "string" ? title : undefined)}
          style={[
            overlayStyles.sheet,
            {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              borderTopLeftRadius: radii.lg,
              borderTopRightRadius: radii.lg,
            },
            style,
          ]}
        >
          <View style={[overlayStyles.handle, { backgroundColor: colors.border }]} />
          {title ? (
            <View style={overlayStyles.header}>
              {typeof title === "string" ? (
                <Typography variant="h4">{title}</Typography>
              ) : (
                title
              )}
              <CloseButton size="sm" onPress={onClose} />
            </View>
          ) : null}
          <SafeAreaView edges={["bottom"]} style={overlayStyles.sheetSafeArea}>
            <KeyboardAvoidingView
              style={{ flex: 1 }}
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
            >
              {scroll ? (
                <ScrollView style={contentStyle} keyboardShouldPersistTaps="handled">
                  {children}
                </ScrollView>
              ) : (
                <View style={[overlayStyles.sheetContent, contentStyle]}>{children}</View>
              )}
            </KeyboardAvoidingView>
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}

export interface DialogProps {
  visible: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Dialog({
  visible,
  onClose,
  title,
  description,
  children,
  actions,
  accessibilityLabel,
  style,
}: DialogProps) {
  const { colors, radii } = useAppTheme();
  const t = useT();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      presentationStyle="overFullScreen"
      onRequestClose={onClose}
    >
      <View style={[overlayStyles.fill, overlayStyles.center]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t("a11y.closeDialog")}
        />
        <View
          accessible
          accessibilityViewIsModal
          accessibilityRole="dialog"
          accessibilityLabel={accessibilityLabel ?? (typeof title === "string" ? title : undefined)}
          style={[
            overlayStyles.dialog,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: radii.md,
            },
            style,
          ]}
        >
          <View style={overlayStyles.header}>
            {typeof title === "string" ? (
              <Typography variant="h4">{title}</Typography>
            ) : (
              title
            )}
            <CloseButton size="sm" onPress={onClose} />
          </View>
          {description ? (
            typeof description === "string" ? (
              <Description>{description}</Description>
            ) : (
              description
            )
          ) : null}
          {children}
          {actions ? <View style={overlayStyles.actions}>{actions}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

interface Anchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PopoverProps {
  label: string;
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: "start" | "center" | "end";
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  triggerStyle?: StyleProp<ViewStyle>;
  panelStyle?: StyleProp<ViewStyle>;
}

/** Small anchored panel. No visual blur or shadow; measured by its trigger. */
export function Popover({
  label,
  children,
  align = "start",
  disabled = false,
  accessibilityLabel,
  style,
  triggerStyle,
  panelStyle,
}: PopoverProps) {
  const { colors, radii } = useAppTheme();
  const t = useT();
  const triggerRef = useRef<ComponentRef<typeof View>>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [focused, setFocused] = useState(false);
  const window = Dimensions.get("window");

  function close() {
    setOpen(false);
  }

  function toggle() {
    if (disabled) return;
    if (open) {
      close();
      return;
    }
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
      setOpen(true);
    });
  }

  const position = anchor ?? { x: 8, y: 8, width: 200, height: 40 };
  const panelWidth = Math.min(Math.max(position.width, 180), window.width - 16);
  let left = position.x;
  if (align === "center") left = position.x + position.width / 2 - panelWidth / 2;
  if (align === "end") left = position.x + position.width - panelWidth;
  left = Math.min(Math.max(left, 8), Math.max(8, window.width - panelWidth - 8));
  const top = position.y + position.height + 4;

  return (
    <View style={style}>
      <Pressable
        ref={triggerRef}
        onPress={toggle}
        disabled={disabled}
        focusable={!disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessible
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ expanded: open, disabled }}
        style={({ pressed }) => [
          overlayStyles.popoverTrigger,
          {
            backgroundColor: colors.card,
            borderColor: focused ? colors.ring : colors.border,
            opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
            borderRadius: radii.sm,
          },
          triggerStyle,
        ]}
      >
        <Text style={{ color: colors.foreground, fontSize: 14 }}>{label}</Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{open ? "▴" : "▾"}</Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        presentationStyle="overFullScreen"
        onRequestClose={close}
      >
        <View style={overlayStyles.fill}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel={t("a11y.close")}
          />
          <View
            style={[
              overlayStyles.popoverPanel,
              {
                top,
                left,
                width: panelWidth,
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: radii.md,
              },
              panelStyle,
            ]}
            accessible
            accessibilityRole="dialog"
          >
            {typeof children === "function" ? children(close) : children}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const overlayStyles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center", padding: 16 },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
    maxHeight: "85%",
  },
  sheetSafeArea: { flex: 1 },
  sheetContent: { flex: 1 },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 8 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 8,
  },
  dialog: { width: "100%", maxWidth: 420, borderWidth: 1, padding: 16, gap: 8 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 8 },
  popoverTrigger: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  popoverPanel: { position: "absolute", borderWidth: 1, padding: 12, maxHeight: 320 },
});

/* -------------------------------------------------------------------------- */
/* Collections                                                                 */
/* -------------------------------------------------------------------------- */

export interface TagOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface TagGroupProps {
  options: TagOption[];
  selectedValues?: string[];
  onSelectionChange?: (values: string[]) => void;
  selectionMode?: "single" | "multiple";
  label?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Filter-style chips with single/multiple selection and explicit a11y states. */
export function TagGroup({
  options,
  selectedValues = [],
  onSelectionChange,
  selectionMode = "single",
  label,
  accessibilityLabel,
  style,
}: TagGroupProps) {
  const { colors, radii } = useAppTheme();
  const [focusedValue, setFocusedValue] = useState<string | null>(null);

  function toggle(option: TagOption) {
    if (option.disabled) return;
    const selected = selectedValues.includes(option.value);
    let next: string[];
    if (selectionMode === "single") {
      next = selected ? [] : [option.value];
    } else {
      next = selected
        ? selectedValues.filter((value) => value !== option.value)
        : [...selectedValues, option.value];
    }
    onSelectionChange?.(next);
  }

  return (
    <View
      style={style}
      accessible
      accessibilityRole="group"
      accessibilityLabel={accessibilityLabel ?? label}
    >
      {label ? <Label style={{ marginBottom: 6 }}>{label}</Label> : null}
      <View style={tagStyles.row}>
        {options.map((option) => {
          const selected = selectedValues.includes(option.value);
          const focused = focusedValue === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => toggle(option)}
              disabled={option.disabled}
              focusable={!option.disabled}
              onFocus={() => setFocusedValue(option.value)}
              onBlur={() =>
                setFocusedValue((current) => (current === option.value ? null : current))
              }
              accessibilityRole={selectionMode === "multiple" ? "checkbox" : "radio"}
              accessibilityLabel={option.label}
              accessibilityState={{ selected, disabled: Boolean(option.disabled), checked: selected }}
              style={({ pressed }) => [
                tagStyles.tag,
                {
                  borderRadius: radii.sm,
                  backgroundColor: selected ? colors.primary : colors.card,
                  borderColor: focused ? colors.ring : selected ? colors.primary : colors.border,
                  borderWidth: focused || selected ? 2 : 1,
                  opacity: option.disabled ? 0.45 : pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text
                style={[
                  tagStyles.text,
                  { color: selected ? colors.primaryForeground : colors.foreground },
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const tagStyles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: { paddingHorizontal: 10, paddingVertical: 6, minHeight: 44, justifyContent: "center" },
  text: { fontSize: 12, fontWeight: "600" },
});

/* -------------------------------------------------------------------------- */
/* Controls                                                                    */
/* -------------------------------------------------------------------------- */

export interface SliderProps {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  showValue?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Tap/drag slider driven by responder events; no external gesture package. */
export function Slider({
  value,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  showValue = false,
  disabled = false,
  accessibilityLabel,
  style,
}: SliderProps) {
  const { colors, radii } = useAppTheme();
  const t = useT();
  const [focused, setFocused] = useState(false);
  const [trackWidth, setTrackWidth] = useState(0);
  const ratio = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;

  const updateFromX = useCallback(
    (x: number) => {
      if (disabled || trackWidth <= 0 || max <= min) return;
      const raw = min + Math.max(0, Math.min(1, x / trackWidth)) * (max - min);
      const next = Math.max(min, Math.min(max, Math.round(raw / step) * step));
      if (next !== value) onValueChange(next);
    },
    [disabled, max, min, onValueChange, step, trackWidth, value],
  );

  return (
    <View style={[sliderStyles.wrapper, style]}>
      {label || showValue ? (
        <View style={sliderStyles.header}>
          {label ? <Label>{label}</Label> : null}
          {showValue ? <Description>{Math.round(value)}</Description> : null}
        </View>
      ) : null}
      <Pressable
        onResponderGrant={(event) => updateFromX(event.nativeEvent.locationX)}
        onResponderMove={(event) => updateFromX(event.nativeEvent.locationX)}
        onStartShouldSetResponder={() => !disabled}
        onMoveShouldSetResponder={() => !disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        disabled={disabled}
        focusable={!disabled}
        hitSlop={{ top: 18, bottom: 18 }}
        accessible
        accessibilityRole="slider"
        accessibilityLabel={accessibilityLabel ?? label ?? t("a11y.slider")}
        accessibilityState={{ disabled }}
        accessibilityValue={{ now: value, min, max }}
        accessibilityActions={[
          { name: "increment", label: t("a11y.increaseQuantity") },
          { name: "decrement", label: t("a11y.decreaseQuantity") },
        ]}
        onAccessibilityAction={(event) => {
          if (disabled) return;
          if (event.nativeEvent.actionName === "increment") {
            onValueChange(Math.min(max, value + step));
          } else if (event.nativeEvent.actionName === "decrement") {
            onValueChange(Math.max(min, value - step));
          }
        }}
        onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
        style={({ pressed }) => [
          sliderStyles.track,
          {
            backgroundColor: colors.secondary,
            borderColor: focused ? colors.ring : "transparent",
            opacity: disabled ? 0.5 : pressed ? 0.9 : 1,
          },
        ]}
      >
        <View
          style={[
            sliderStyles.fill,
            {
              width: `${ratio * 100}%`,
              backgroundColor: colors.primary,
              borderRadius: radii.sm,
            },
          ]}
        />
        <View
          style={[
            sliderStyles.thumb,
            {
              left: `${ratio * 100}%`,
              backgroundColor: colors.primary,
              borderColor: colors.card,
              borderRadius: radii.sm,
            },
          ]}
        />
      </Pressable>
    </View>
  );
}

const sliderStyles = StyleSheet.create({
  wrapper: { marginBottom: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  track: {
    height: 8,
    borderWidth: 1,
    justifyContent: "center",
    marginVertical: 8,
  },
  fill: { height: "100%" },
  thumb: {
    position: "absolute",
    width: 16,
    height: 16,
    marginLeft: -8,
    borderWidth: 2,
  },
});

/* -------------------------------------------------------------------------- */
/* Feedback                                                                    */
/* -------------------------------------------------------------------------- */

export interface NumberValueProps {
  value?: string;
  minor?: number;
  locale?: Locale;
  label?: string;
  tone?: "default" | "primary" | "success" | "warning" | "danger";
  size?: "sm" | "md" | "lg";
  style?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

/** Formatted currency/number text with semantic tone and size tokens. */
export function NumberValue({
  value,
  minor,
  locale,
  label,
  tone = "default",
  size = "md",
  style,
  accessibilityLabel,
}: NumberValueProps) {
  const { colors } = useAppTheme();
  const text = value ?? (minor === undefined ? "" : formatMoney(minor, locale));
  const color =
    tone === "primary"
      ? colors.primary
      : tone === "success"
        ? colors.success
        : tone === "warning"
          ? colors.warning
          : tone === "danger"
            ? colors.destructive
            : colors.foreground;

  return (
    <Text
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? (label ? `${label}: ${text}` : text)}
      style={[
        numberStyles.base,
        size === "sm" ? numberStyles.sm : size === "lg" ? numberStyles.lg : numberStyles.md,
        { color },
        style,
      ]}
    >
      {text}
    </Text>
  );
}

const numberStyles = StyleSheet.create({
  base: { fontWeight: "700", fontVariant: ["tabular-nums"] },
  sm: { fontSize: 13 },
  md: { fontSize: 15 },
  lg: { fontSize: 19 },
});

export interface ProgressCircleProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  tone?: "primary" | "success" | "warning" | "danger";
  label?: string;
  showValue?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Circular progress ring approximated with four themed border quadrants. */
export function ProgressCircle({
  value,
  max = 100,
  size = 56,
  strokeWidth = 5,
  tone = "primary",
  label,
  showValue = false,
  style,
}: ProgressCircleProps) {
  const { colors } = useAppTheme();
  const { locale } = useLocale();
  const t = useT();
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const accent =
    tone === "success"
      ? colors.success
      : tone === "warning"
        ? colors.warning
        : tone === "danger"
          ? colors.destructive
          : colors.primary;
  const inactive = colors.secondary;

  return (
    <View
      style={[progressCircleStyles.wrapper, style]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? t("a11y.progress")}
      accessibilityValue={{ now: value, min: 0, max }}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: strokeWidth,
          borderColor: inactive,
          borderTopColor: ratio >= 0.75 ? accent : inactive,
          borderRightColor: ratio >= 0.5 ? accent : inactive,
          borderBottomColor: ratio >= 0.25 ? accent : inactive,
          borderLeftColor: ratio > 0 ? accent : inactive,
        }}
      >
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              margin: strokeWidth,
              borderRadius: Math.max(0, size / 2 - strokeWidth),
              backgroundColor: colors.card,
              alignItems: "center",
              justifyContent: "center",
            },
          ]}
        >
          <Text style={{ color: colors.foreground, fontSize: size <= 48 ? 11 : 13, fontWeight: "700" }}>
            {showValue
              ? `${formatQuantity(Math.round(ratio * 100), locale)}%`
              : formatQuantity(value, locale)}
          </Text>
        </View>
      </View>
      {label ? <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>{label}</Text> : null}
    </View>
  );
}

const progressCircleStyles = StyleSheet.create({
  wrapper: { alignItems: "center", gap: 4, marginBottom: 12 },
});

export interface TrendChipProps {
  value: number;
  suffix?: string;
  label?: string;
  positiveIsGood?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function TrendChip({
  value,
  suffix = "%",
  label,
  positiveIsGood = true,
  style,
}: TrendChipProps) {
  const { colors, radii } = useAppTheme();
  const { locale } = useLocale();
  const t = useT();
  const positive = value >= 0;
  const good = positive === positiveIsGood;
  const accent = good ? colors.success : colors.destructive;
  const formattedValue = formatNumber(Math.abs(value), locale);
  return (
    <View
      style={[
        trendStyles.base,
        {
          backgroundColor: withAlpha(accent, 0.12),
          borderColor: accent,
          borderRadius: radii.sm,
        },
        style,
      ]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${label ?? t("a11y.trend")} ${t(positive ? "a11y.up" : "a11y.down")} ${formattedValue}${suffix}`}
    >
      <Text style={{ color: accent, fontSize: 12, fontWeight: "700" }}>
        {positive ? "▲" : "▼"} {formattedValue}
        {suffix}
      </Text>
      {label ? <Text style={{ color: accent, fontSize: 12 }}>{label}</Text> : null}
    </View>
  );
}

const trendStyles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
});

/* -------------------------------------------------------------------------- */
/* Media                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Forward-compatible thumbnail resolution: prefer a backend-provided resized
 * variant, then fall back to the full image. The current API only supplies
 * `imageUrl`, so the extra keys are optional and harmless until it does.
 */
export interface ImageVariants {
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  imageUrlSmall?: string | null;
}

export function menuThumbnailUri(item: ImageVariants): string | null {
  return item.thumbnailUrl ?? item.imageUrlSmall ?? item.imageUrl ?? null;
}

const prefetchedUris = new Set<string>();

/** Warm the native image cache for the first visible thumbnails only. */
export function prefetchThumbnails(uris: (string | null | undefined)[], limit = 8): void {
  if (Platform.OS === "web" || typeof Image.prefetch !== "function") return;
  for (const uri of uris.slice(0, limit)) {
    if (!uri || prefetchedUris.has(uri)) continue;
    prefetchedUris.add(uri);
    void Image.prefetch(uri).catch(() => {
      prefetchedUris.delete(uri);
    });
  }
}

export interface ThumbnailImageProps {
  uri: string;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
}

/** RN Image thumbnails with Android's decode-time downscale and a11y role. */
export function ThumbnailImage({ uri, style, accessibilityLabel }: ThumbnailImageProps) {
  return (
    <Image
      source={{ uri }}
      resizeMode="cover"
      resizeMethod="resize"
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={style}
    />
  );
}

export type AvatarTone = "neutral" | "success" | "warning" | "danger" | "info";

export interface AvatarGroupEntry {
  name?: string;
  source?: ImageSourcePropType;
  tone?: AvatarTone;
}

export interface AvatarGroupProps {
  avatars: AvatarGroupEntry[];
  max?: number;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function AvatarGroup({ avatars, max = 4, size = 36, style }: AvatarGroupProps) {
  const { colors, radii } = useAppTheme();
  const { locale } = useLocale();
  const t = useT();
  const shown = avatars.slice(0, max);
  const overflow = Math.max(0, avatars.length - shown.length);

  return (
    <View
      style={[avatarGroupStyles.row, style]}
      accessible
      accessibilityRole="group"
      accessibilityLabel={t("a11y.people")}
    >
      {shown.map((avatar, index) => {
        const accent =
          avatar.tone === "success"
            ? colors.success
            : avatar.tone === "warning"
              ? colors.warning
              : avatar.tone === "danger"
                ? colors.destructive
                : avatar.tone === "info"
                  ? colors.info
                  : colors.primary;
        return (
          <View
            key={index}
            style={[
              avatarGroupStyles.item,
              {
                width: size,
                height: size,
                marginLeft: index > 0 ? -8 : 0,
                borderColor: colors.card,
                backgroundColor: withAlpha(accent, 0.14),
                borderRadius: size / 2,
              },
            ]}
            accessible
            accessibilityRole="image"
            accessibilityLabel={avatar.name ?? initialsFor()}
          >
            {avatar.source ? (
              <Image
                source={avatar.source}
                style={[
                  avatarGroupStyles.image,
                  { width: size, height: size, borderRadius: size / 2 },
                ]}
              />
            ) : (
              <Text style={{ color: accent, fontSize: Math.max(11, Math.round(size * 0.36)), fontWeight: "700" }}>
                {initialsFor(avatar.name)}
              </Text>
            )}
          </View>
        );
      })}
      {overflow > 0 ? (
        <View
          style={[
            avatarGroupStyles.item,
            {
              width: size,
              height: size,
              marginLeft: -8,
              borderColor: colors.card,
              backgroundColor: colors.secondary,
              borderRadius: radii.xl,
            },
          ]}
          accessible
          accessibilityRole="text"
          accessibilityLabel={`${formatNumber(overflow, locale)} ${t("a11y.people")}`}
        >
          <Text style={{ color: colors.mutedForeground, fontSize: 12, fontWeight: "700" }}>
            +{formatNumber(overflow, locale)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const avatarGroupStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  item: { alignItems: "center", justifyContent: "center", borderWidth: 2 },
  image: { resizeMode: "cover" },
});

/* -------------------------------------------------------------------------- */
/* Typography                                                                  */
/* -------------------------------------------------------------------------- */

export type TypographyVariant =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "body"
  | "small"
  | "caption"
  | "label";

export type TypographyTone = "foreground" | "muted" | "primary" | "success" | "warning" | "danger";

export interface TypographyProps {
  children: ReactNode;
  variant?: TypographyVariant;
  weight?: "regular" | "medium" | "semibold" | "bold";
  tone?: TypographyTone;
  align?: "auto" | "left" | "center" | "right";
  numberOfLines?: number;
  accessibilityRole?: "heading" | "text";
  accessibilityLabel?: string;
  style?: StyleProp<TextStyle>;
}

/** Single text primitive with semantic variants and theme tokens. */
export function Typography({
  children,
  variant = "body",
  weight = "regular",
  tone = "foreground",
  align,
  numberOfLines,
  accessibilityRole = "text",
  accessibilityLabel,
  style,
}: TypographyProps) {
  const { colors } = useAppTheme();
  const color =
    tone === "muted"
      ? colors.mutedForeground
      : tone === "primary"
        ? colors.primary
        : tone === "success"
          ? colors.success
          : tone === "warning"
            ? colors.warning
            : tone === "danger"
              ? colors.destructive
              : colors.foreground;
  const variantStyle =
    variant === "h1"
      ? typographyStyles.h1
      : variant === "h2"
        ? typographyStyles.h2
        : variant === "h3"
          ? typographyStyles.h3
          : variant === "h4"
            ? typographyStyles.h4
            : variant === "small"
              ? typographyStyles.small
              : variant === "caption"
                ? typographyStyles.caption
                : variant === "label"
                  ? typographyStyles.label
                  : typographyStyles.body;

  return (
    <Text
      accessible
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      numberOfLines={numberOfLines}
      style={[
        variantStyle,
        typographyStyles[weight],
        { color },
        align ? { textAlign: align } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const typographyStyles = StyleSheet.create({
  h1: { fontSize: 26, fontWeight: "700", lineHeight: 32 },
  h2: { fontSize: 22, fontWeight: "700", lineHeight: 28 },
  h3: { fontSize: 18, fontWeight: "700", lineHeight: 24 },
  h4: { fontSize: 15, fontWeight: "600", lineHeight: 21 },
  body: { fontSize: 14, lineHeight: 20 },
  small: { fontSize: 13, lineHeight: 18 },
  caption: { fontSize: 12, lineHeight: 16 },
  label: { fontSize: 12, fontWeight: "600", lineHeight: 16 },
  regular: { fontWeight: "400" },
  medium: { fontWeight: "500" },
  semibold: { fontWeight: "600" },
  bold: { fontWeight: "700" },
});

/* -------------------------------------------------------------------------- */
/* Layout & data display                                                       */
/* -------------------------------------------------------------------------- */

export interface ScrollShadowProps {
  children: ReactNode;
  orientation?: "horizontal" | "vertical";
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/** Subtle bordered scroll container; fades are intentionally avoided. */
export function ScrollShadow({
  children,
  orientation = "horizontal",
  style,
  contentContainerStyle,
}: ScrollShadowProps) {
  const { colors, radii } = useAppTheme();
  return (
    <ScrollView
      horizontal={orientation === "horizontal"}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={[
        scrollShadowStyles.base,
        { borderColor: colors.border, borderRadius: radii.sm },
        style,
      ]}
      contentContainerStyle={contentContainerStyle}
    >
      {children}
    </ScrollView>
  );
}

const scrollShadowStyles = StyleSheet.create({
  base: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 6 },
});

export interface WidgetProps {
  title: ReactNode;
  value: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  tone?: AvatarTone;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Compact metric tile with optional press affordance and semantic accent. */
export function Widget({
  title,
  value,
  description,
  icon,
  tone = "neutral",
  onPress,
  accessibilityLabel,
  style,
}: WidgetProps) {
  const { colors, radii } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const accent =
    tone === "success"
      ? colors.success
      : tone === "warning"
        ? colors.warning
        : tone === "danger"
          ? colors.destructive
          : tone === "info"
            ? colors.info
            : colors.primary;
  const content = (
    <>
      <View style={widgetStyles.top}>
        {typeof title === "string" ? (
          <Typography variant="label" tone="muted">
            {title}
          </Typography>
        ) : (
          title
        )}
        {icon}
      </View>
      {typeof value === "string" ? (
        <Typography variant="h3" accessibilityRole="text">
          {value}
        </Typography>
      ) : (
        value
      )}
      {description ? (
        typeof description === "string" ? (
          <Typography variant="caption" tone="muted">
            {description}
          </Typography>
        ) : (
          description
        )
      ) : null}
    </>
  );
  const wrapperStyle = [
    widgetStyles.base,
    {
      backgroundColor: colors.card,
      borderColor: focused ? colors.ring : colors.border,
      borderLeftColor: accent,
      borderRadius: radii.md,
    },
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        focusable
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessible
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? (typeof title === "string" ? title : undefined)}
        style={({ pressed }) => [wrapperStyle, pressed ? { opacity: 0.85 } : null]}
      >
        {content}
      </Pressable>
    );
  }
  return <View style={wrapperStyle}>{content}</View>;
}

const widgetStyles = StyleSheet.create({
  base: { borderWidth: 1, borderLeftWidth: 3, padding: 12, gap: 4, marginBottom: 12 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
});
