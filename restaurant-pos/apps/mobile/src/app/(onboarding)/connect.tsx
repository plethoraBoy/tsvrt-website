import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Button,
  ConnectionBadge,
  Input,
  haptic,
  useToast,
} from "@/components/design-system";
import { useConnection } from "@/features/connection/useConnection";
import { friendlyApiMessage } from "@/lib/api/errors";
import { lanUrlHint, normalizeLanUrl, parsePairingPayload } from "@/lib/api/url";
import { safeBottomInset, safeTopInset } from "@/lib/safeArea";
import { useSessionStore } from "@/store/session";

export default function ConnectScreen() {
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const connection = useConnection();
  const status = useSessionStore((state) => state.connectionStatus);
  const [address, setAddress] = useState("");
  const [pairingToken, setPairingToken] = useState("");
  const [addressError, setAddressError] = useState<string | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const lastScan = useRef(0);

  const handleScanned = useCallback(
    (result: { data: string }) => {
      const now = Date.now();
      if (now - lastScan.current < 2000) return;
      lastScan.current = now;
      haptic("selection");
      try {
        const parsed = parsePairingPayload(result.data);
        setAddress(parsed.serverUrl);
        setPairingToken(parsed.token ?? "");
        setAddressError(null);
        toast.success("QR code captured. Review the details, then connect.");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "That QR code could not be read.");
      }
    },
    [toast],
  );

  const connect = useCallback(() => {
    let serverUrl: string;
    try {
      serverUrl = normalizeLanUrl(address);
      setAddressError(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "That server address is not valid.";
      setAddressError(message);
      haptic("error");
      toast.error(message);
      return;
    }
    connection.mutate(
      { serverUrl, pairingToken },
      {
        onSuccess: () => router.replace("/login"),
        onError: (error) => toast.error(error instanceof Error ? error.message : friendlyApiMessage(error)),
      },
    );
  }, [address, connection, pairingToken, router, toast]);

  const cameraAvailable = Platform.OS !== "web" && permission?.granted;
  const showCameraRequest = Platform.OS !== "web" && permission && !permission.granted;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-background"
      style={{ flex: 1 }}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <View
          className="w-full gap-5 px-4"
          style={{ maxWidth: 720, alignSelf: "center", paddingTop: safeTopInset(insets.top) + 16, paddingBottom: safeBottomInset(insets.bottom) + 24 }}
        >
          <View className="gap-2">
            <Text className="text-caption font-semibold uppercase tracking-wide text-primary">Step 1 of 2</Text>
            <Text className="text-display font-bold text-foreground">Connect to your register</Text>
            <Text className="text-body text-muted-foreground">
              Scan the QR code on the desktop app, or enter its local network address.
            </Text>
            <ConnectionBadge online={status === "online"} style={{ marginTop: 8 }} />
          </View>

          <View className="overflow-hidden rounded-2xl border border-border bg-surface">
            {cameraAvailable ? (
              <CameraView
                style={{ height: 240 }}
                barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                onBarcodeScanned={handleScanned}
              />
            ) : (
              <View className="min-h-40 items-center justify-center gap-2 px-4 py-6">
                <Text className="text-center text-label text-muted-foreground">
                  {showCameraRequest
                    ? "Camera access is off. Scanning is optional — manual entry works too."
                    : "Camera is unavailable here. Enter the address below."}
                </Text>
                {showCameraRequest ? (
                  <Button label="Enable camera" variant="outline" size="sm" onPress={() => void requestPermission()} />
                ) : null}
              </View>
            )}
          </View>

          <View className="gap-4">
            <Input
              label="Server address"
              value={address}
              onChangeText={setAddress}
              placeholder="192.168.1.20:3000"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              returnKeyType="go"
              onSubmitEditing={connect}
              error={addressError}
              helperText={`Saved as ${lanUrlHint(address)}`}
              testID="server-address"
            />
            <Input
              label="Pairing token"
              value={pairingToken}
              onChangeText={setPairingToken}
              placeholder="Shared secret (if required)"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              helperText="Optional. Leave blank if the server has no POS_PAIRING_TOKEN."
              testID="pairing-token"
            />
            <Button
              label="Connect"
              size="lg"
              onPress={connect}
              loading={connection.isPending}
              testID="connect-button"
            />
          </View>

          <Text className="text-caption text-muted-foreground">
            mDNS discovery is not enabled in this build. Use the QR code or type the address. Both devices must be on the
            same Wi-Fi network.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
