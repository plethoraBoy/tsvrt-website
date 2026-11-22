import "../../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";
import { AppProviders } from "@/providers/AppProviders";
import { useAppTheme } from "@/providers/ThemeProvider";

function RootNavigator() {
  const { resolvedTheme } = useAppTheme();
  return (
    <View style={{ flex: 1 }} className={resolvedTheme === "dark" ? "dark" : ""}>
      <StatusBar style={resolvedTheme === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
    </View>
  );
}

export default function RootLayout() {
  return (
    <AppErrorBoundary>
      <AppProviders>
        <RootNavigator />
      </AppProviders>
    </AppErrorBoundary>
  );
}
