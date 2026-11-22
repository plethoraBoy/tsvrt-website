import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

export interface DropdownItem {
  key: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
  danger?: boolean;
  selected?: boolean;
  /** Trailing affordance for a selected item. Defaults to a checkmark. */
  selectionIndicator?: "checkmark" | "dot" | false;
  onPress?: () => void;
  /** Draws a separator above the item. */
  separator?: boolean;
}

export interface DropdownSection {
  key?: string;
  title?: string;
  items: DropdownItem[];
}

export interface DropdownProps {
  /** Accessible name shown as the trigger caption. */
  label: string;
  /** Optional current value shown beneath the caption in the default trigger. */
  valueLabel?: string;
  items?: DropdownItem[];
  sections?: DropdownSection[];
  /** Custom trigger content; still wrapped in an accessible Pressable. */
  trigger?: ReactNode;
  align?: "start" | "center" | "end";
  disabled?: boolean;
  menuStyle?: StyleProp<ViewStyle>;
  triggerStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

interface Anchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * HeroUI-inspired single-choice menu: accessible trigger, anchored popover,
 * optional sections, icons, descriptions, selection checks and danger items.
 */
export function Dropdown({
  label,
  valueLabel,
  items,
  sections,
  trigger,
  align = "start",
  disabled = false,
  menuStyle,
  triggerStyle,
  accessibilityLabel,
}: DropdownProps) {
  const { colors, radii } = useAppTheme();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [triggerFocused, setTriggerFocused] = useState(false);
  const [focusedItemKey, setFocusedItemKey] = useState<string | null>(null);
  const triggerRef = useRef<ComponentRef<typeof View>>(null);

  const sectionList: DropdownSection[] = sections ?? [{ items: items ?? [] }];
  const flatItems = sectionList.flatMap((section) => section.items);
  const window = Dimensions.get("window");

  function openMenu() {
    if (disabled) return;
    if (!triggerRef.current) {
      setOpen(true);
      return;
    }
    triggerRef.current.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
      setOpen(true);
    });
  }

  function closeMenu() {
    setOpen(false);
  }

  function select(item: DropdownItem) {
    if (item.disabled) return;
    item.onPress?.();
    closeMenu();
  }

  const position = anchor ?? { x: 8, y: 8, width: 200, height: 40 };
  const menuWidth = Math.min(Math.max(position.width, 200), window.width - 16);
  const sectionCount = sectionList.filter((section) => section.title).length;
  const estimatedHeight = Math.min(320, 8 + flatItems.length * 48 + sectionCount * 28);
  const below = position.y + position.height + 4;
  const placeAbove = Boolean(anchor) && window.height - below - 8 < Math.min(estimatedHeight, 160);

  let menuLeft = position.x;
  if (align === "center") menuLeft = position.x + position.width / 2 - menuWidth / 2;
  if (align === "end") menuLeft = position.x + position.width - menuWidth;
  menuLeft = Math.min(Math.max(menuLeft, 8), Math.max(8, window.width - menuWidth - 8));

  const menuTop = placeAbove
    ? Math.max(8, position.y - estimatedHeight - 4)
    : below;

  return (
    <View style={triggerStyle}>
      <Pressable
        ref={triggerRef}
        onPress={openMenu}
        disabled={disabled}
        focusable={!disabled}
        onFocus={() => setTriggerFocused(true)}
        onBlur={() => setTriggerFocused(false)}
        accessible
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ expanded: open, disabled }}
        style={({ pressed }) => [
          dropdownStyles.trigger,
          {
            backgroundColor: colors.card,
            borderColor: triggerFocused ? colors.ring : colors.border,
            opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          },
        ]}
      >
        {trigger ?? (
          <>
            <View style={dropdownStyles.triggerText}>
              <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{label}</Text>
              <Text
                style={{ color: colors.foreground, fontSize: 14, fontWeight: "600" }}
                numberOfLines={1}
              >
                {valueLabel ?? label}
              </Text>
            </View>
            <Text style={{ color: colors.mutedForeground, fontSize: 14 }}>▾</Text>
          </>
        )}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        presentationStyle="overFullScreen"
        onRequestClose={closeMenu}
      >
        <View style={dropdownStyles.overlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeMenu}
            accessibilityRole="button"
            accessibilityLabel={t("a11y.closeMenu")}
          />
          <View
            style={[
              dropdownStyles.menu,
              {
                top: menuTop,
                left: menuLeft,
                width: menuWidth,
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: radii.md,
              },
              menuStyle,
            ]}
          >
            <ScrollView style={dropdownStyles.menuScroll} showsVerticalScrollIndicator={false}>
              {sectionList.map((section, sectionIndex) => (
                <View key={section.key ?? `section-${sectionIndex}`}>
                  {sectionIndex > 0 ? (
                    <View style={[dropdownStyles.separator, { backgroundColor: colors.border }]} />
                  ) : null}
                  {section.title ? (
                    <Text style={[dropdownStyles.sectionTitle, { color: colors.mutedForeground }]}>
                      {section.title}
                    </Text>
                  ) : null}
                  {section.items.map((item) => (
                    <View key={item.key}>
                      {item.separator ? (
                        <View style={[dropdownStyles.separator, { backgroundColor: colors.border }]} />
                      ) : null}
                      <Pressable
                        onPress={() => select(item)}
                        disabled={item.disabled}
                        focusable={!item.disabled}
                        onFocus={() => setFocusedItemKey(item.key)}
                        onBlur={() =>
                          setFocusedItemKey((current) => (current === item.key ? null : current))
                        }
                        accessibilityRole="menuitem"
                        accessibilityLabel={item.label}
                        accessibilityState={{ disabled: Boolean(item.disabled), selected: Boolean(item.selected) }}
                        style={({ pressed }) => [
                          dropdownStyles.item,
                          {
                            backgroundColor:
                              focusedItemKey === item.key || (pressed && !item.disabled)
                                ? colors.accent
                                : "transparent",
                            opacity: item.disabled ? 0.45 : 1,
                          },
                        ]}
                      >
                        <View style={dropdownStyles.itemIcon}>{item.icon ?? null}</View>
                        <View style={dropdownStyles.itemText}>
                          <Text
                            style={{
                              color: item.danger ? colors.destructive : colors.foreground,
                              fontSize: 14,
                              fontWeight: item.selected ? "600" : "400",
                            }}
                            numberOfLines={1}
                          >
                            {item.label}
                          </Text>
                          {item.description ? (
                            <Text
                              style={{ color: colors.mutedForeground, fontSize: 12 }}
                              numberOfLines={2}
                            >
                              {item.description}
                            </Text>
                          ) : null}
                        </View>
                        {item.selected && item.selectionIndicator !== false ? (
                          item.selectionIndicator === "dot" ? (
                            <View
                              style={[
                                dropdownStyles.dot,
                                { backgroundColor: item.danger ? colors.destructive : colors.primary },
                              ]}
                            />
                          ) : (
                            <Text
                              style={{
                                color: item.danger ? colors.destructive : colors.primary,
                                fontSize: 14,
                                fontWeight: "700",
                              }}
                            >
                              ✓
                            </Text>
                          )
                        ) : null}
                      </Pressable>
                    </View>
                  ))}
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const dropdownStyles = StyleSheet.create({
  trigger: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  triggerText: { flexShrink: 1, gap: 2 },
  overlay: { flex: 1 },
  menu: { position: "absolute", borderWidth: 1, paddingVertical: 4, overflow: "hidden" },
  menuScroll: { maxHeight: 320 },
  separator: { height: 1, marginHorizontal: 12, marginVertical: 4 },
  sectionTitle: { fontSize: 12, fontWeight: "600", paddingHorizontal: 12, paddingTop: 6, paddingBottom: 4 },
  item: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  itemIcon: { width: 20, alignItems: "center", justifyContent: "center" },
  itemText: { flex: 1, gap: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
