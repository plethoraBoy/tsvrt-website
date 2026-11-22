import { QueryClientProvider } from "@tanstack/react-query";
import * as Network from "expo-network";
import { useEffect, useState, type ReactNode } from "react";
import { AppState, ActivityIndicator, Text, View } from "react-native";
import { ToastProvider } from "@/components/designSystem";
import { api } from "@/lib/api";
import { discoverBackendUrl, resolveInitialBackendUrl } from "@/lib/backendDiscovery";
import { queryClient } from "@/lib/queryClient";
import { paletteFor } from "@/lib/theme";
import { translate } from "@/lib/i18n";
import { registerForPushNotifications } from "@/lib/notifications";
import { readOfflineSession } from "@/lib/offlineSession";
import { hydrateTokens, resetTokenHydration } from "@/lib/secureTokenStorage";
import { useCartStore } from "@/stores/cart";
import { useLocalOrdersStore } from "@/stores/localOrders";
import { useNotificationStore } from "@/stores/notifications";
import { useOfflineStore } from "@/stores/offline";
import { usePreferencesStore } from "@/stores/preferences";
import { AccessProvider } from "./AccessProvider";
import { AuthProvider } from "./AuthProvider";
import { LocaleProvider } from "./LocaleProvider";
import { SyncProvider } from "./SyncProvider";
import { ThemeProvider } from "./ThemeProvider";

function Splash() {
  const splashColors = paletteFor("light");
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: splashColors.foreground,
      }}
    >
      <ActivityIndicator color={splashColors.primary} />
      <Text style={{ marginTop: 16, color: splashColors.card, fontSize: 16 }}>
        {translate("en", "app.name")}
      </Text>
    </View>
  );
}

function BootGate({
  children,
}: {
  children: (offlineAccess: boolean) => ReactNode;
}) {
  const [ready, setReady] = useState(false);
  const [offlineAccess, setOfflineAccess] = useState(false);

  useEffect(() => {
    let active = true;
    let networkSubscription: { remove: () => void } | null = null;
    let appStateSubscription: { remove: () => void } | null = null;
    let discoveryRun = 0;

    const applyBackend = async () => {
      const run = ++discoveryRun;
      let backendUrl: string;
      try {
        backendUrl = await discoverBackendUrl();
      } catch {
        return; // Keep the last known-good URL; discovery is best-effort.
      }
      if (!active || run !== discoveryRun) return;
      if (api.getBaseUrl() === backendUrl) return;
      api.setBaseUrl(backendUrl);
      // Tokens belong to the backend that issued them.
      queryClient.clear();
    };

    void (async () => {
      try {
        const bootResults = await Promise.all([
          readOfflineSession(),
          hydrateTokens(),
          usePreferencesStore.getState().hydrate(),
          useCartStore.getState().hydrate(),
          useOfflineStore.getState().hydrate(),
          useNotificationStore.getState().hydrate(),
          useLocalOrdersStore.getState().hydrate(),
          // Local-only: never probe the network before rendering the login screen.
          resolveInitialBackendUrl(),
        ]);
        if (!active) return;

        const savedOfflineAccess = bootResults[0] as boolean;
        const initialBackendUrl = bootResults[7] as string;
        api.setBaseUrl(initialBackendUrl);
        setOfflineAccess(savedOfflineAccess);
      } catch {
        // Every individual hydrator is defensive; this is the final guard so a
        // storage/native-module failure can never leave the user on a blank splash.
        if (active) setOfflineAccess(false);
      } finally {
        if (active) setReady(true);
      }

      void registerForPushNotifications().catch(() => undefined);

      // Discovery runs after the UI is interactive and is time-boxed internally.
      void applyBackend().catch(() => undefined);

      networkSubscription = Network.addNetworkStateListener(() => {
        void applyBackend().catch(() => undefined);
      });
      appStateSubscription = AppState.addEventListener("change", (state) => {
        if (state !== "active") return;
        resetTokenHydration();
        void applyBackend().catch(() => undefined);
      });
    })();

    return () => {
      active = false;
      networkSubscription?.remove();
      appStateSubscription?.remove();
    };
  }, []);

  if (!ready) return <Splash />;
  return <>{children(offlineAccess)}</>;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <BootGate>
        {(offlineAccess) => (
          <LocaleProvider>
            <ThemeProvider>
              <AuthProvider initialOfflineAccess={offlineAccess}>
                <AccessProvider>
                  <ToastProvider>
                    <SyncProvider>{children}</SyncProvider>
                  </ToastProvider>
                </AccessProvider>
              </AuthProvider>
            </ThemeProvider>
          </LocaleProvider>
        )}
      </BootGate>
    </QueryClientProvider>
  );
}
