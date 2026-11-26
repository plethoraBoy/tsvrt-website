import "../../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { View } from "react-native";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";
import { SessionBootstrap } from "@/features/auth/SessionBootstrap";
import { AppProviders } from "@/providers/AppProviders";
import { useAppTheme } from "@/providers/ThemeProvider";
import { themeVars } from "@/theme";

function RootNavigator() {
  const { resolvedTheme } = useAppTheme();
  return (
    <GestureHandlerRootView className="flex-1">
      <View
        className={resolvedTheme === "dark" ? "dark flex-1" : "flex-1"}
        style={themeVars(resolvedTheme)}
      >
        <StatusBar style={resolvedTheme === "dark" ? "light" : "dark"} />
        <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
      </View>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return (
    <AppErrorBoundary>
      <AppProviders>
        <SessionBootstrap>
          <RootNavigator />
        </SessionBootstrap>
      </AppProviders>
    </AppErrorBoundary>
  );
}
