import { Component, type ErrorInfo, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BRAND } from "@/components/BrandLogo";
import { captureMobileException } from "@/lib/monitoring";

interface State {
  error: Error | null;
}

/**
 * Last-resort JS error boundary. Release builds disable React Native's red box,
 * so an uncaught render error can look like an immediate app close. Displaying
 * the real error keeps the failure diagnosable instead of silently hiding it.
 */
export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`${BRAND.applicationName} fatal render error`, error, info.componentStack);
    captureMobileException(error, { operation: "mobile.render.error" });
  }

  private reset = (): void => {
    this.setState({ error: null });
  };

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.eyebrow}>{BRAND.applicationName.toUpperCase()}</Text>
          <Text style={styles.title}>The app hit an unexpected error</Text>
          <Text style={styles.message}>
            This screen shows the actual failure instead of closing silently. Share the details below with support.
          </Text>
          <View style={styles.details}>
            <Text style={styles.detailsLabel}>ERROR</Text>
            <Text style={styles.detailsText}>{error.message || String(error)}</Text>
            {error.stack ? (
              <>
                <Text style={[styles.detailsLabel, styles.stackLabel]}>STACK</Text>
                <Text style={styles.stackText}>{error.stack}</Text>
              </>
            ) : null}
          </View>
          <Text style={styles.retry} onPress={this.reset} accessibilityRole="button">
            Try again
          </Text>
        </ScrollView>
      </SafeAreaView>
    );
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0B1220" },
  content: { flexGrow: 1, justifyContent: "center", padding: 20, gap: 12 },
  eyebrow: { color: "#38BDF8", fontSize: 12, fontWeight: "800", letterSpacing: 1.4 },
  title: { color: "#F8FAFC", fontSize: 22, fontWeight: "700" },
  message: { color: "#CBD5E1", fontSize: 14, lineHeight: 20 },
  details: {
    marginTop: 8,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#111C2E",
    borderWidth: 1,
    borderColor: "#1E293B",
  },
  detailsLabel: { color: "#F87171", fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  detailsText: { color: "#E2E8F0", fontSize: 13, lineHeight: 19, marginTop: 6 },
  stackLabel: { marginTop: 12 },
  stackText: { color: "#94A3B8", fontSize: 11, lineHeight: 16, marginTop: 6 },
  retry: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: "#38BDF8",
    color: "#061522",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
    textAlignVertical: "center",
    overflow: "hidden",
    marginTop: 8,
  },
});
