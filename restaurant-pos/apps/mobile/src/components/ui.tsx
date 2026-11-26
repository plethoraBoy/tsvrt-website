import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useMemo,
  useState,
  type ElementRef,
  type ReactNode,
  type Ref,
} from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { BrandLogo } from "@/components/BrandLogo";
import { useAppTheme } from "@/providers/ThemeProvider";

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

interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Wrap the content so form inputs stay above the on-screen keyboard. */
  keyboardAvoiding?: boolean;
  /** Safe-area edges. Defaults to top + bottom; pass `["top"]` for legacy top-only screens. */
  safeAreaEdges?: Edge[];
}

export function Screen({
  children,
  scroll = true,
  style,
  contentStyle,
  refreshing,
  onRefresh,
  keyboardAvoiding = false,
  safeAreaEdges = ["top", "bottom"],
}: ScreenProps) {
  const { colors, spacing } = useAppTheme();
  const body = (
    <View
      className="flex-1 p-page"
      style={[{ flex: 1, padding: spacing.page, backgroundColor: colors.background }, style]}
    >
      {children}
    </View>
  );
  const content = scroll ? (
    <ScrollView
      className="flex-1"
      contentContainerStyle={[{ flexGrow: 1 }, contentStyle]}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} />
        ) : undefined
      }
      keyboardShouldPersistTaps="handled"
    >
      {body}
    </ScrollView>
  ) : (
    body
  );

  return (
    <SafeAreaView
      className="flex-1"
      edges={safeAreaEdges}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          className="flex-1"
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

export type CardVariant = "default" | "secondary" | "tertiary" | "transparent";

export interface CardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  /** `default` is the elevated surface; `secondary`/`tertiary` lower prominence. */
  variant?: CardVariant;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/**
 * Token-based surface. The original `{ children, style, onPress }` shape is
 * unchanged, with variants and composable header/content/footer parts added.
 */
export function Card({
  children,
  style,
  onPress,
  variant = "default",
  disabled = false,
  accessibilityLabel,
}: CardProps) {
  const { colors, radii } = useAppTheme();
  const [focused, setFocused] = useState(false);

  const surface =
    variant === "secondary"
      ? colors.secondary
      : variant === "tertiary"
        ? colors.accent
        : variant === "transparent"
          ? "transparent"
          : colors.card;
  const borderColor = variant === "transparent" ? "transparent" : colors.border;
  const cardStyle = [
    styles.card,
    {
      backgroundColor: surface,
      borderColor: focused ? colors.ring : borderColor,
      borderRadius: radii.lg,
    },
    variant === "transparent" ? { padding: 0, borderWidth: 0 } : null,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        className="mb-3 rounded-lg border p-3.5"
        onPress={onPress}
        disabled={disabled}
        focusable={!disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          cardStyle,
          pressed && !disabled ? { opacity: 0.85 } : null,
          disabled ? { opacity: 0.55 } : null,
        ]}
      >
        {children}
      </Pressable>
    );
  }
  return <View className="mb-3 rounded-lg border p-3.5" style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { padding: 14, borderWidth: 1, marginBottom: 12 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderWidth: 1, marginBottom: 16 },
  titleIcon: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  titleRail: { width: 4, alignSelf: "stretch", minHeight: 36 },
  title: { fontSize: 20, lineHeight: 25, fontWeight: "700" },
  subtitle: { fontSize: 12, lineHeight: 17 },
});

export interface CardHeaderProps {
  children?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function CardHeader({ children, title, description, action, style }: CardHeaderProps) {
  return (
    <View className="flex-row items-start justify-between gap-3" style={[cardPartStyles.header, style]}>
      <View className="flex-1 gap-0.5" style={{ flex: 1, gap: 2 }}>
        {title ? <CardTitle>{title}</CardTitle> : null}
        {description ? <CardDescription>{description}</CardDescription> : null}
        {children}
      </View>
      {action}
    </View>
  );
}

export function CardTitle({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  const { colors } = useAppTheme();
  return (
    <Text
      className="text-card-title font-semibold"
      style={[cardPartStyles.title, { color: colors.foreground }, style]}
    >
      {children}
    </Text>
  );
}

export function CardDescription({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  const { colors } = useAppTheme();
  return (
    <Text
      className="text-caption leading-4"
      style={[cardPartStyles.description, { color: colors.mutedForeground }, style]}
    >
      {children}
    </Text>
  );
}

export function CardContent({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View className="gap-1" style={[cardPartStyles.content, style]}>{children}</View>;
}

export function CardFooter({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppTheme();
  return (
    <View
      className="flex-row items-center gap-2"
      style={[cardPartStyles.footer, { borderTopColor: colors.border }, style]}
    >
      {children}
    </View>
  );
}

const cardPartStyles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 10 },
  title: { fontSize: 15, fontWeight: "600" },
  description: { fontSize: 12, lineHeight: 17 },
  content: { gap: 4 },
  footer: { flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: 1, paddingTop: 10, marginTop: 10 },
});

export function ScreenTitle({
  title,
  subtitle,
  action,
  eyebrow,
  icon,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  eyebrow?: string;
  icon?: ReactNode;
}) {
  const { colors, radii, isDark } = useAppTheme();
  return (
    <View
      style={[
        styles.titleRow,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: radii.lg,
        },
      ]}
    >
      {icon ? (
        <View
          style={[
            styles.titleIcon,
            { backgroundColor: withAlpha(colors.primary, 0.12), borderRadius: radii.md },
          ]}
        >
          {icon}
        </View>
      ) : (
        <View style={[styles.titleRail, { backgroundColor: colors.primary, borderRadius: radii.sm }]} />
      )}
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        {eyebrow ? (
          <BrandLogo
            variant="symbol"
            theme={isDark ? "dark" : "light"}
            width={30}
            accessibilityLabel={eyebrow}
          />
        ) : null}
        <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {action ? <View style={{ flexShrink: 0 }}>{action}</View> : null}
    </View>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <View style={sectionStyles.row}>
      <View style={[sectionStyles.marker, { backgroundColor: colors.primary }]} />
      <Text style={[sectionStyles.text, { color: colors.foreground, flexShrink: 1 }]} numberOfLines={1}>
        {title}
      </Text>
      {action ? <View style={{ marginLeft: "auto", flexShrink: 0 }}>{action}</View> : null}
    </View>
  );
}

const sectionStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10, minHeight: 24 },
  marker: { width: 3, height: 16, borderRadius: 2 },
  text: { fontSize: 15, fontWeight: "700" },
});

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "tertiary"
  | "outline"
  | "ghost"
  | "danger"
  | "dangerSoft"
  | "danger-soft";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  /** Compatibility alias for `loading`. */
  pending?: boolean;
  fullWidth?: boolean;
  /** Leading or trailing icon; with `size="icon"` it is the only content. */
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

/** Token-based button: semantic variants, sizes, focus/press/loading states. */
export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  pending = false,
  fullWidth = false,
  icon,
  iconPosition = "start",
  style,
  textStyle,
  accessibilityLabel,
  testID,
}: ButtonProps) {
  const { colors, radii } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const busy = loading || pending;
  const inactive = disabled || busy;
  const iconOnly = size === "icon";

  let background = "transparent";
  let foreground = colors.foreground;
  let borderColor = "transparent";
  switch (variant) {
    case "primary":
      background = colors.primary;
      foreground = colors.primaryForeground;
      break;
    case "secondary":
      background = colors.secondary;
      break;
    case "tertiary":
      background = colors.accent;
      foreground = colors.primary;
      break;
    case "outline":
      borderColor = colors.border;
      break;
    case "danger":
      background = colors.destructive;
      foreground = colors.primaryForeground;
      break;
    case "dangerSoft":
    case "danger-soft":
      background = withAlpha(colors.destructive, 0.12);
      foreground = colors.destructive;
      break;
    case "ghost":
    default:
      break;
  }

  const sizeStyle =
    size === "sm"
      ? buttonStyles.sm
      : size === "lg"
        ? buttonStyles.lg
        : iconOnly
          ? buttonStyles.icon
          : buttonStyles.md;
  const labelStyle =
    size === "sm" ? buttonStyles.labelSm : size === "lg" ? buttonStyles.labelLg : buttonStyles.label;

  const iconNode = icon ? <View style={buttonStyles.iconWrap}>{icon}</View> : null;

  return (
    <Pressable
      className="min-h-11 flex-row items-center justify-center rounded-md border"
      testID={testID}
      onPress={onPress}
      disabled={inactive}
      focusable={!inactive}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy }}
      style={({ pressed }) => [
        buttonStyles.base,
        sizeStyle,
        {
          backgroundColor: background,
          borderColor: focused ? colors.ring : borderColor,
          borderRadius: radii.md,
          opacity: inactive ? 0.45 : pressed ? 0.82 : 1,
        },
        fullWidth ? { alignSelf: "stretch", width: "100%" } : null,
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={foreground} />
      ) : iconOnly ? (
        icon
      ) : (
        <View className="flex-row items-center gap-2" style={buttonStyles.content}>
          {iconPosition === "start" ? iconNode : null}
          <Text
            className="text-body font-semibold"
            style={[labelStyle, { color: foreground, flexShrink: 1 }, textStyle]}
            numberOfLines={1}
          >
            {label}
          </Text>
          {iconPosition === "end" ? iconNode : null}
        </View>
      )}
    </Pressable>
  );
}

const buttonStyles = StyleSheet.create({
  base: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    flexDirection: "row",
  },
  sm: { minHeight: 44, paddingHorizontal: 12 },
  md: { minHeight: 44, paddingHorizontal: 16 },
  lg: { minHeight: 48, paddingHorizontal: 20 },
  icon: { width: 44, height: 44, minHeight: 44, paddingHorizontal: 0 },
  content: { flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  iconWrap: { alignItems: "center", justifyContent: "center" },
  label: { fontSize: 14, fontWeight: "600" },
  labelSm: { fontSize: 13, fontWeight: "600" },
  labelLg: { fontSize: 15, fontWeight: "600" },
});

export interface ButtonGroupProps {
  children: ReactNode;
  orientation?: "horizontal" | "vertical";
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Attaches sibling buttons into a single group. */
export function ButtonGroup({
  children,
  orientation = "horizontal",
  variant,
  size,
  disabled = false,
  fullWidth = false,
  style,
}: ButtonGroupProps) {
  const count = Children.count(children);
  const vertical = orientation === "vertical";
  return (
    <View
      style={[
        groupStyles.container,
        vertical ? { flexDirection: "column" } : { flexDirection: "row" },
        fullWidth ? { alignSelf: "stretch" } : null,
        style,
      ]}
    >
      {Children.map(children, (child, index) => {
        if (!isValidElement<ButtonProps>(child)) return child;
        const first = index === 0;
        const last = index === count - 1;
        return cloneElement(child, {
          variant: variant ?? child.props.variant ?? "secondary",
          size: size ?? child.props.size ?? "sm",
          disabled: disabled || child.props.disabled,
          style: [
            first ? null : vertical ? { marginTop: -1 } : { marginLeft: -1 },
            vertical
              ? { borderTopLeftRadius: 0, borderTopRightRadius: 0 }
              : { borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
            last
              ? null
              : vertical
                ? { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }
                : { borderTopRightRadius: 0, borderBottomRightRadius: 0 },
            child.props.style,
          ],
        });
      })}
    </View>
  );
}

const groupStyles = StyleSheet.create({
  container: { flexWrap: "wrap", alignItems: "stretch", gap: 6 },
});

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";
export type BadgeVariant = "solid" | "soft" | "outline";

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  variant?: BadgeVariant;
  dot?: boolean;
  size?: "sm" | "md";
  style?: StyleProp<ViewStyle>;
}

export function Badge({
  label,
  tone = "neutral",
  variant = "solid",
  dot = false,
  size = "sm",
  style,
}: BadgeProps) {
  const { colors, radii, isDark } = useAppTheme();
  const semantic =
    tone === "success"
      ? colors.success
      : tone === "warning"
        ? colors.warning
        : tone === "danger"
          ? colors.destructive
          : tone === "info"
            ? colors.info
            : colors.mutedForeground;

  const background =
    variant === "soft"
      ? tone === "neutral"
        ? colors.secondary
        : withAlpha(semantic, 0.14)
      : variant === "outline"
        ? "transparent"
        : tone === "neutral"
          ? colors.muted
          : semantic;
  const foreground =
    variant === "soft" || variant === "outline"
      ? semantic
      : tone === "neutral"
        ? colors.mutedForeground
        : isDark
          ? colors.background
          : colors.primaryForeground;
  const borderColor = variant === "outline" ? semantic : "transparent";

  return (
    <View
      className="flex-row items-center gap-1 self-start rounded-sm border"
      style={[
        badgeStyles.base,
        size === "md" ? badgeStyles.md : badgeStyles.sm,
        {
          backgroundColor: background,
          borderColor,
          borderRadius: radii.sm,
        },
        style,
      ]}
    >
      {dot ? (
        <View style={[badgeStyles.dot, { backgroundColor: foreground }]} />
      ) : null}
      <Text
        className="text-micro font-bold"
        style={{ color: foreground, fontSize: size === "md" ? 12 : 11, fontWeight: "700", flexShrink: 1 }}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

/** Chip is the compact status primitive. */
export function Chip({ variant = "soft", ...props }: BadgeProps) {
  return <Badge variant={variant} {...props} />;
}

const badgeStyles = StyleSheet.create({
  base: { flexDirection: "row", alignItems: "center", gap: 5, borderWidth: 1, alignSelf: "flex-start" },
  sm: { paddingHorizontal: 8, paddingVertical: 4 },
  md: { paddingHorizontal: 10, paddingVertical: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});

export type AlertTone = "info" | "success" | "warning" | "danger";

export interface AlertProps {
  title: string;
  description?: string;
  tone?: AlertTone;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Tone-based icon + title + description status message. */
export function Alert({ title, description, tone = "info", action, style }: AlertProps) {
  const { colors, radii } = useAppTheme();
  const accent =
    tone === "success"
      ? colors.success
      : tone === "warning"
        ? colors.warning
        : tone === "danger"
          ? colors.destructive
          : colors.info;
  const glyph = tone === "success" ? "✓" : tone === "info" ? "i" : "!";

  return (
    <View
      className="flex-row items-start gap-2.5 rounded-md px-2.5 py-2"
      accessible
      accessibilityRole="alert"
      style={[
        alertStyles.container,
        {
          backgroundColor: withAlpha(accent, 0.08),
          borderLeftColor: accent,
          borderRadius: radii.md,
        },
        style,
      ]}
    >
      <View style={[alertStyles.icon, { backgroundColor: accent }]}>
        <Text style={{ color: colors.primaryForeground, fontSize: 12, fontWeight: "700" }}>{glyph}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={[alertStyles.title, { color: colors.foreground }]} numberOfLines={2}>
          {title}
        </Text>
        {description ? (
          <Text style={[alertStyles.description, { color: colors.mutedForeground }]}>{description}</Text>
        ) : null}
      </View>
      {action ? <View style={{ flexShrink: 0 }}>{action}</View> : null}
    </View>
  );
}

const alertStyles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderLeftWidth: 3,
    paddingHorizontal: 10,
    paddingVertical: 9,
    marginBottom: 10,
  },
  icon: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 13, fontWeight: "600" },
  description: { fontSize: 12, lineHeight: 17 },
});

/** Standard API-failure state with an optional retry action. */
export function ErrorState({
  message,
  description,
  retryLabel,
  onRetry,
  style,
}: {
  message: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Alert
      tone="danger"
      title={message}
      description={description}
      style={style}
      action={
        onRetry && retryLabel ? (
          <Button label={retryLabel} variant="dangerSoft" size="sm" onPress={onRetry} />
        ) : undefined
      }
    />
  );
}

export function Spinner({
  size = "small",
  color,
  style,
}: {
  size?: "small" | "large" | number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppTheme();
  return <ActivityIndicator size={size} color={color ?? colors.primary} style={style} />;
}

export function Skeleton({
  width = "100%",
  height = 12,
  borderRadius,
  animated = true,
  tone = "secondary",
  style,
}: {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  animated?: boolean;
  tone?: "secondary" | "accent";
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, radii } = useAppTheme();
  const fade = useMemo(() => new Animated.Value(animated ? 0.5 : 0.8), [animated]);

  useEffect(() => {
    if (!animated) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(fade, {
          toValue: 0.95,
          duration: 700,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(fade, {
          toValue: 0.5,
          duration: 700,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animated, fade]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: borderRadius ?? radii.sm,
          backgroundColor: tone === "accent" ? colors.accent : colors.secondary,
          opacity: fade,
        },
        style,
      ]}
    />
  );
}

export interface SkeletonGroupProps {
  rows?: number;
  widths?: (number | string)[];
  height?: number;
  gap?: number;
  animated?: boolean;
  tone?: "secondary" | "accent";
  style?: StyleProp<ViewStyle>;
}

/** Several skeleton lines with optional per-row widths. */
export function SkeletonGroup({
  rows = 3,
  widths,
  height = 12,
  gap = 8,
  animated = true,
  tone = "secondary",
  style,
}: SkeletonGroupProps) {
  return (
    <View style={[skeletonGroupStyles.column, { gap }, style]}>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton
          key={index}
          width={widths?.[index] ?? "100%"}
          height={height}
          animated={animated}
          tone={tone}
        />
      ))}
    </View>
  );
}

const skeletonGroupStyles = StyleSheet.create({
  column: { flexDirection: "column" },
});

export interface InputProps extends Omit<TextInputProps, "style"> {
  label?: string;
  description?: string;
  error?: string | null;
  invalid?: boolean;
  variant?: "primary" | "secondary";
  size?: "sm" | "md";
  /** Container style; use `inputStyle` for the native text input. */
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  startElement?: ReactNode;
  endElement?: ReactNode;
  readOnly?: boolean;
  /** Ref to the native TextInput, for focus chaining. */
  inputRef?: Ref<ElementRef<typeof TextInput>>;
}

/** Token-based input with label, description, error and focus states. */
export function Input({
  label,
  description,
  error,
  invalid = false,
  variant = "primary",
  size = "md",
  style,
  inputStyle,
  startElement,
  endElement,
  readOnly = false,
  onFocus,
  onBlur,
  placeholderTextColor,
  editable,
  multiline,
  accessibilityLabel,
  inputRef,
  ...rest
}: InputProps) {
  const { colors, radii } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const hasError = invalid || Boolean(error);

  return (
    <View className="mb-field" style={[inputStyles.wrapper, style]}>
      {label ? (
        <Text className="mb-1 text-caption font-semibold" style={[inputStyles.label, { color: colors.foreground }]}>
          {label}
        </Text>
      ) : null}
      <View
        className="min-h-11 flex-row items-center gap-2 rounded-md border px-3 py-1.5"
        style={[
          inputStyles.field,
          size === "sm" ? inputStyles.fieldSm : null,
          multiline ? inputStyles.fieldMultiline : null,
          {
            backgroundColor: hasError
              ? withAlpha(colors.destructive, 0.06)
              : variant === "secondary"
                ? colors.secondary
                : colors.card,
            borderColor: hasError ? colors.destructive : focused ? colors.ring : colors.border,
            borderWidth: focused || hasError ? 2 : 1,
            borderRadius: radii.md,
            opacity: readOnly ? 0.75 : 1,
          },
        ]}
      >
        {startElement}
        <TextInput
          {...rest}
          ref={inputRef}
          multiline={multiline}
          editable={editable !== false && !readOnly}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          placeholderTextColor={placeholderTextColor ?? colors.mutedForeground}
          accessibilityLabel={accessibilityLabel ?? label}
          className="min-w-0 flex-1 py-0 text-body"
          style={[
            inputStyles.input,
            {
              color: colors.foreground,
              fontSize: size === "sm" ? 13 : 14,
              textAlignVertical: multiline ? "top" : "center",
            },
            inputStyle,
          ]}
        />
        {endElement}
      </View>
      {error ? (
        <Text className="mt-1 text-caption leading-4" style={[inputStyles.help, { color: colors.destructive }]}>
          {error}
        </Text>
      ) : description ? (
        <Text className="mt-1 text-caption leading-4" style={[inputStyles.help, { color: colors.mutedForeground }]}>
          {description}
        </Text>
      ) : null}
    </View>
  );
}

const inputStyles = StyleSheet.create({
  wrapper: { marginBottom: 12 },
  label: { fontSize: 12, fontWeight: "600", marginBottom: 6 },
  field: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  fieldSm: { minHeight: 44 },
  fieldMultiline: { alignItems: "flex-start" },
  input: { flex: 1, paddingVertical: 0, fontSize: 14 },
  help: { fontSize: 12, lineHeight: 16, marginTop: 4 },
});

export interface TextAreaProps extends Omit<InputProps, "multiline"> {
  minHeight?: number;
}

export function TextArea({ minHeight = 80, inputStyle, ...props }: TextAreaProps) {
  return (
    <Input
      {...props}
      multiline
      inputStyle={[textareaStyles.input, { minHeight }, inputStyle]}
    />
  );
}

const textareaStyles = StyleSheet.create({
  input: { textAlignVertical: "top", paddingTop: 6, paddingBottom: 6 },
});

export function SearchField({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}) {
  return (
    <Input
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={undefined}
      accessibilityLabel={placeholder}
      variant="secondary"
      style={{ marginBottom: 12 }}
      autoCorrect={false}
    />
  );
}

export interface CheckboxProps {
  checked: boolean;
  onValueChange?: (checked: boolean) => void;
  /** Legacy callback alias; both callbacks fire when supplied. */
  onPress?: () => void;
  label?: ReactNode;
  description?: string;
  disabled?: boolean;
  invalid?: boolean;
  size?: "sm" | "md";
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Checkbox({
  checked,
  onValueChange,
  onPress,
  label,
  description,
  disabled = false,
  invalid = false,
  size = "md",
  accessibilityLabel,
  style,
}: CheckboxProps) {
  const { colors, radii } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const box = size === "sm" ? 18 : 20;

  function toggle() {
    if (disabled) return;
    onValueChange?.(!checked);
    onPress?.();
  }

  return (
    <Pressable
      onPress={toggle}
      disabled={disabled}
      focusable={!disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={accessibilityLabel ?? (typeof label === "string" ? label : undefined)}
      style={({ pressed }) => [
        checkboxStyles.row,
        { opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      <View
        style={[
          checkboxStyles.box,
          {
            width: box,
            height: box,
            borderRadius: radii.sm,
            borderWidth: focused ? 2 : 1,
            borderColor: invalid ? colors.destructive : focused ? colors.ring : checked ? colors.primary : colors.border,
            backgroundColor: checked ? colors.primary : colors.card,
          },
        ]}
      >
        {checked ? (
          <Text style={{ color: colors.primaryForeground, fontSize: box - 8, fontWeight: "700", lineHeight: box - 5 }}>
            ✓
          </Text>
        ) : null}
      </View>
      {label ? (
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          {typeof label === "string" ? (
            <Text style={{ color: checked ? colors.primary : colors.foreground, fontSize: 14 }}>
              {label}
            </Text>
          ) : (
            label
          )}
          {description ? (
            <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{description}</Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const checkboxStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  box: { alignItems: "center", justifyContent: "center" },
});

export interface SwitchProps {
  checked: boolean;
  onValueChange?: (checked: boolean) => void;
  /** Legacy callback alias; both callbacks fire when supplied. */
  onPress?: () => void;
  label?: ReactNode;
  description?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Switch({
  checked,
  onValueChange,
  onPress,
  label,
  description,
  disabled = false,
  accessibilityLabel,
  style,
}: SwitchProps) {
  const { colors, radii } = useAppTheme();
  const [focused, setFocused] = useState(false);

  function toggle() {
    if (disabled) return;
    onValueChange?.(!checked);
    onPress?.();
  }

  return (
    <Pressable
      onPress={toggle}
      disabled={disabled}
      focusable={!disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="switch"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={accessibilityLabel ?? (typeof label === "string" ? label : undefined)}
      style={({ pressed }) => [
        switchStyles.row,
        { opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      <View
        style={[
          switchStyles.track,
          {
            backgroundColor: checked ? colors.primary : colors.secondary,
            borderColor: focused ? colors.ring : colors.border,
            borderRadius: radii.xl,
          },
        ]}
      >
        <View
          style={[
            switchStyles.thumb,
            {
              backgroundColor: colors.card,
              transform: [{ translateX: checked ? 18 : 0 }],
            },
          ]}
        />
      </View>
      {label ? (
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          {typeof label === "string" ? (
            <Text style={{ color: colors.foreground, fontSize: 14 }}>{label}</Text>
          ) : (
            label
          )}
          {description ? (
            <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{description}</Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const switchStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  track: { width: 40, height: 22, borderWidth: 1, padding: 2, justifyContent: "center" },
  thumb: { width: 16, height: 16, borderRadius: 8 },
});

export function Separator({
  orientation = "horizontal",
  thickness = 1,
  label,
  style,
}: {
  orientation?: "horizontal" | "vertical";
  thickness?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppTheme();
  if (orientation === "vertical") {
    return (
      <View
        style={[
          { width: thickness, alignSelf: "stretch", backgroundColor: colors.border },
          style,
        ]}
      />
    );
  }
  if (label) {
    return (
      <View style={[separatorStyles.labelRow, style]}>
        <View style={{ flex: 1, height: thickness, backgroundColor: colors.border }} />
        <Text style={{ color: colors.mutedForeground, fontSize: 11, marginHorizontal: 8 }}>{label}</Text>
        <View style={{ flex: 1, height: thickness, backgroundColor: colors.border }} />
      </View>
    );
  }
  return <View style={[{ height: thickness, backgroundColor: colors.border }, style]} />;
}

const separatorStyles = StyleSheet.create({
  labelRow: { flexDirection: "row", alignItems: "center", marginVertical: 8 },
});

export function Avatar({
  name,
  source,
  size = 36,
  tone = "neutral",
  style,
}: {
  name?: string;
  source?: ImageSourcePropType;
  size?: number;
  tone?: BadgeTone;
  style?: StyleProp<ImageStyle>;
}) {
  const { colors, radii } = useAppTheme();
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

  if (source) {
    return (
      <Image
        source={source}
        style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.secondary }, style]}
      />
    );
  }

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: radii.xl,
          backgroundColor: withAlpha(accent, 0.14),
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <Text style={{ color: accent, fontSize: Math.max(11, Math.round(size * 0.36)), fontWeight: "700" }}>
        {initialsFor(name)}
      </Text>
    </View>
  );
}

export function ProgressBar({
  value,
  max = 100,
  tone = "primary",
  label,
  showValue = false,
  style,
}: {
  value: number;
  max?: number;
  tone?: "primary" | "success" | "warning" | "danger";
  label?: string;
  showValue?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, radii } = useAppTheme();
  const accent =
    tone === "success"
      ? colors.success
      : tone === "warning"
        ? colors.warning
        : tone === "danger"
          ? colors.destructive
          : colors.primary;
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;

  return (
    <View style={[progressStyles.wrapper, style]}>
      {label || showValue ? (
        <View style={progressStyles.header}>
          {label ? <Text style={{ color: colors.foreground, fontSize: 12, fontWeight: "600" }}>{label}</Text> : null}
          {showValue ? <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{Math.round(ratio * 100)}%</Text> : null}
        </View>
      ) : null}
      <View style={{ height: 6, borderRadius: radii.sm, backgroundColor: colors.secondary, overflow: "hidden" }}>
        <View
          style={{
            width: `${ratio * 100}%`,
            height: "100%",
            borderRadius: radii.sm,
            backgroundColor: accent,
          }}
        />
      </View>
    </View>
  );
}

const progressStyles = StyleSheet.create({
  wrapper: { gap: 6, marginBottom: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
});

export function Kbd({ children }: { children: ReactNode }) {
  const { colors, radii } = useAppTheme();
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radii.sm,
        backgroundColor: colors.secondary,
        paddingHorizontal: 6,
        paddingVertical: 2,
      }}
    >
      <Text style={{ color: colors.foreground, fontSize: 11, fontWeight: "600" }}>{children}</Text>
    </View>
  );
}

export interface TableRowProps {
  title: ReactNode;
  description?: ReactNode;
  trailing?: ReactNode;
  accessory?: ReactNode;
  selected?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Compact table-like row with hover/pressed/focus and selected states. */
export function TableRow({
  title,
  description,
  trailing,
  accessory,
  selected = false,
  onPress,
  accessibilityLabel,
  style,
}: TableRowProps) {
  const { colors, radii } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const content = (
    <>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        {typeof title === "string" ? (
          <Text style={{ color: colors.foreground, fontSize: 14, fontWeight: "600" }} numberOfLines={1}>
            {title}
          </Text>
        ) : (
          title
        )}
        {description ? (
          typeof description === "string" ? (
            <Text style={{ color: colors.mutedForeground, fontSize: 12 }} numberOfLines={1}>
              {description}
            </Text>
          ) : (
            description
          )
        ) : null}
      </View>
      <View style={{ alignItems: "flex-end", gap: 4, minWidth: 0, flexShrink: 0 }}>
        {trailing}
        {accessory}
      </View>
    </>
  );
  const rowStyle = [
    tableRowStyles.row,
    {
      borderBottomColor: focused ? colors.ring : colors.border,
      borderRadius: focused ? radii.sm : 0,
      backgroundColor: selected ? colors.accent : "transparent",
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
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected }}
        style={({ pressed }) => [rowStyle, pressed ? { opacity: 0.75 } : null]}
      >
        {content}
      </Pressable>
    );
  }
  return <View style={rowStyle}>{content}</View>;
}

const tableRowStyles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
});

export interface SegmentOption<T extends string> {
  label: string;
  value: T;
  disabled?: boolean;
}

export type SegmentedVariant = "primary" | "secondary";

export interface SegmentedProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  /** Legacy callback used by existing call sites. */
  onChange?: (value: T) => void;
  /** Preferred callback alias; both callbacks fire when supplied. */
  onValueChange?: (value: T) => void;
  /** `primary` renders a filled indicator, `secondary` an underline. */
  variant?: SegmentedVariant;
  disabled?: boolean;
  align?: "start" | "center";
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Token-based segmented control. The generic `options` / `value` / `onChange`
 * signature is preserved so existing screens continue to work unchanged.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  onValueChange,
  variant = "primary",
  disabled = false,
  align = "start",
  style,
  contentContainerStyle,
  accessibilityLabel,
}: SegmentedProps<T>) {
  const { colors, radii } = useAppTheme();
  const [focusedValue, setFocusedValue] = useState<string | null>(null);

  // Inline option arrays change identity on every render; this key keeps the
  // animation values stable while still reacting to option changes.
  const optionKey = options
    .map((option) => `${option.value}:${option.disabled ? "1" : "0"}`)
    .join("|");

  const indicators = useMemo<Record<string, Animated.Value>>(
    () =>
      Object.fromEntries(
        options.map((option) => [option.value, new Animated.Value(option.value === value ? 1 : 0)]),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [optionKey],
  );

  useEffect(() => {
    for (const option of options) {
      const indicator = indicators[option.value];
      if (!indicator) continue;
      Animated.timing(indicator, {
        toValue: option.value === value ? 1 : 0,
        duration: 150,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    }
    // optionKey represents the options array without its unstable identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, optionKey, indicators]);

  function select(option: SegmentOption<T>) {
    if (disabled || option.disabled || option.value === value) return;
    onChange?.(option.value);
    onValueChange?.(option.value);
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[segmentedStyles.scroll, style]}
      contentContainerStyle={[
        align === "center" ? { flexGrow: 1, flexDirection: "row" } : null,
        contentContainerStyle,
      ]}
      accessible
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
    >
      <View
        style={[
          segmentedStyles.track,
          align === "center"
            ? { justifyContent: "center", alignSelf: "stretch" }
            : { justifyContent: "flex-start" },
          variant === "primary"
            ? { backgroundColor: colors.secondary, borderRadius: radii.md, padding: 2 }
            : { borderBottomWidth: 1, borderBottomColor: colors.border },
        ]}
      >
        {options.map((option) => {
          const selected = option.value === value;
          const optionDisabled = disabled || Boolean(option.disabled);
          const indicator = indicators[option.value];
          return (
            <Pressable
              key={option.value}
              onPress={() => select(option)}
              disabled={optionDisabled}
              focusable={!optionDisabled}
              onFocus={() => setFocusedValue(option.value)}
              onBlur={() =>
                setFocusedValue((current) => (current === option.value ? null : current))
              }
              accessibilityRole="tab"
              accessibilityLabel={option.label}
              accessibilityState={{ selected, disabled: optionDisabled }}
              style={({ pressed }) => [
                segmentedStyles.option,
                variant === "primary"
                  ? {
                      borderRadius: radii.sm,
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      ...(focusedValue === option.value
                        ? { borderWidth: 1, borderColor: colors.ring }
                        : null),
                    }
                  : {
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      ...(focusedValue === option.value
                        ? { borderBottomColor: colors.ring, borderBottomWidth: 2 }
                        : null),
                    },
                optionDisabled
                  ? { opacity: 0.45 }
                  : pressed && !selected && variant === "primary"
                    ? { backgroundColor: colors.accent }
                    : pressed
                      ? { opacity: 0.8 }
                      : null,
              ]}
            >
              {indicator ? (
                variant === "primary" ? (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      StyleSheet.absoluteFill,
                      { backgroundColor: colors.primary, borderRadius: radii.sm, opacity: indicator },
                    ]}
                  />
                ) : (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      segmentedStyles.underline,
                      { backgroundColor: colors.primary, opacity: indicator },
                    ]}
                  />
                )
              ) : null}
              <Text
                style={[
                  segmentedStyles.label,
                  {
                    color: selected
                      ? variant === "primary"
                        ? colors.primaryForeground
                        : colors.primary
                      : variant === "primary"
                        ? colors.foreground
                        : colors.mutedForeground,
                    fontWeight: selected ? "700" : "500",
                  },
                ]}
                numberOfLines={1}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const segmentedStyles = StyleSheet.create({
  scroll: { marginBottom: 12 },
  track: { flexDirection: "row", gap: 4 },
  option: { alignItems: "center", justifyContent: "center", minHeight: 44 },
  label: { fontSize: 13 },
  underline: { position: "absolute", left: 8, right: 8, bottom: 0, height: 2, borderRadius: 1 },
});

export interface EmptyStateProps {
  message: string;
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Empty placeholder. `message` stays the primary text for backwards compatibility. */
export function EmptyState({
  message,
  title,
  description,
  icon,
  action,
  style,
}: EmptyStateProps) {
  const { colors, radii } = useAppTheme();
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={title ? `${title}. ${message}` : message}
      style={[
        emptyStyles.wrap,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: radii.lg,
        },
        style,
      ]}
    >
      {icon ? (
        <View
          style={[
            emptyStyles.icon,
            { backgroundColor: withAlpha(colors.primary, 0.1), borderRadius: radii.xl },
          ]}
        >
          {icon}
        </View>
      ) : null}
      {title ? <Text style={[emptyStyles.title, { color: colors.foreground }]}>{title}</Text> : null}
      <Text style={[emptyStyles.text, { color: colors.mutedForeground }]}>{message}</Text>
      {description ? (
        <Text style={[emptyStyles.description, { color: colors.mutedForeground }]}>{description}</Text>
      ) : null}
      {action}
    </View>
  );
}

const emptyStyles = StyleSheet.create({
  wrap: {
    minHeight: 160,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    marginBottom: 12,
  },
  icon: { width: 48, height: 48, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  title: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  text: { fontSize: 14, lineHeight: 20, textAlign: "center" },
  description: { fontSize: 12, lineHeight: 17, textAlign: "center" },
});

export function LoadingState({ label }: { label?: string }) {
  const { colors, radii, isDark } = useAppTheme();
  return (
    <View style={emptyStyles.wrap}>
      <View
        className="items-center justify-center"
        style={[
          emptyStyles.icon,
          { backgroundColor: withAlpha(colors.primary, 0.1), borderRadius: radii.xl },
        ]}
      >
        <BrandLogo variant="symbol" theme={isDark ? "dark" : "light"} width={34} />
      </View>
      <Spinner color={colors.primary} />
      {label ? <Text style={[emptyStyles.text, { color: colors.mutedForeground }]}>{label}</Text> : null}
    </View>
  );
}

export function KeyValue({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={keyValueStyles.row}>
      <Text
        style={{ color: colors.mutedForeground, fontSize: 13, flexShrink: 1, minWidth: 0 }}
        numberOfLines={1}
      >
        {label}
      </Text>
      <Text
        style={{
          color: colors.foreground,
          fontSize: 13,
          fontWeight: "600",
          flexShrink: 1,
          minWidth: 0,
          textAlign: "right",
        }}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

const keyValueStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 40,
    paddingVertical: 6,
    gap: 16,
  },
});

export function StatCard({ label, value, tone }: { label: string; value: string; tone?: BadgeTone }) {
  const { colors, radii } = useAppTheme();
  const accent = tone === "success" ? colors.success : tone === "danger" ? colors.destructive : colors.primary;
  return (
    <Card
      style={{
        flexGrow: 1,
        flexBasis: "46%",
        minHeight: 92,
        marginBottom: 10,
        borderLeftWidth: 3,
        borderLeftColor: accent,
        borderRadius: radii.lg,
      }}
    >
      <Text style={{ color: colors.mutedForeground, fontSize: 12, fontWeight: "500" }} numberOfLines={1}>
        {label}
      </Text>
      <Text
        style={{ color: colors.foreground, fontSize: 20, lineHeight: 25, fontWeight: "700", marginTop: 6 }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Local token-based kit (see `./kit`)                                         */
/* -------------------------------------------------------------------------- */

export {
  Accordion,
  AvatarGroup,
  BottomSheet,
  CloseButton,
  ControlField,
  Description,
  Dialog,
  FieldError,
  InputGroup,
  InputOTP,
  Label,
  LinkButton,
  ListGroup,
  ListItem,
  NumberValue,
  Popover,
  ProgressCircle,
  RadioGroup,
  ScrollShadow,
  Select,
  Slider,
  Stepper,
  TagGroup,
  TrendChip,
  Typography,
  Widget,
} from "./kit";
export type {
  AccordionItem,
  AccordionProps,
  AvatarGroupEntry,
  AvatarGroupProps,
  AvatarTone,
  BottomSheetProps,
  CloseButtonProps,
  ControlFieldProps,
  DescriptionProps,
  DialogProps,
  FieldErrorProps,
  InputGroupProps,
  InputOTPProps,
  LabelProps,
  LinkButtonProps,
  ListGroupProps,
  ListItemProps,
  NumberValueProps,
  PopoverProps,
  ProgressCircleProps,
  RadioGroupProps,
  RadioOption,
  ScrollShadowProps,
  SelectOption,
  SelectProps,
  SliderProps,
  StepperProps,
  TagGroupProps,
  TagOption,
  TrendChipProps,
  TypographyProps,
  TypographyTone,
  TypographyVariant,
  WidgetProps,
} from "./kit";

/** The shared text primitive is also available as `Text`. */
export { Typography as Text } from "./kit";

/** Familiar compatibility names for primitives already present in this file. */
export { Input as TextField };
export type { InputProps as TextFieldProps };
export { Segmented as Tabs };
export type { SegmentOption as TabOption, SegmentedProps as TabsProps };
export { Card as Surface };
export type { CardProps as SurfaceProps };

/** `Menu` is the compatibility name for the existing standalone Dropdown. */
export { Dropdown as Menu } from "./Dropdown";
export type {
  DropdownItem as MenuItem,
  DropdownProps as MenuProps,
  DropdownSection as MenuSection,
} from "./Dropdown";
