import { CameraView, useCameraPermissions, type BarcodeType } from "expo-camera";
import { useCallback, useRef } from "react";
import { Text, View } from "react-native";
import { Button, LoadingDots } from "@/components/design-system";

/** QR + the common retail symbologies used for SKU labels. */
export const SELL_BARCODE_TYPES: readonly BarcodeType[] = ["qr", "ean13", "ean8", "upc_a", "upc_e", "code128"];

export interface BarCodeScannerProps {
  onScan: (code: string) => void;
}

/**
 * expo-camera barcode scanner. It is mounted only while the scan sheet is
 * visible, so the camera is released as soon as a code is read or the sheet
 * closes. The first scan wins; duplicate frames cannot add twice.
 */
export function BarCodeScanner({ onScan }: BarCodeScannerProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const scanned = useRef(false);

  const handleScanned = useCallback(
    ({ data }: { data: string }) => {
      if (scanned.current || !data) return;
      scanned.current = true;
      onScan(data);
    },
    [onScan],
  );

  if (!permission) {
    return (
      <View className="min-h-80 flex-1 items-center justify-center rounded-2xl bg-muted" accessibilityRole="progressbar" accessibilityLabel="Starting camera">
        <LoadingDots colorClass="bg-foreground" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View className="min-h-80 flex-1 items-center justify-center gap-3 rounded-2xl bg-muted p-4">
        <Text className="text-center text-body text-foreground">
          Camera access is needed to scan product barcodes.
        </Text>
        <Button label="Enable camera" onPress={() => void requestPermission()} />
      </View>
    );
  }

  return (
    <View className="min-h-80 flex-1 overflow-hidden rounded-2xl bg-muted" accessibilityRole="adjustable" accessibilityLabel="Barcode scanner">
      <CameraView
        style={{ flex: 1 }}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: [...SELL_BARCODE_TYPES] }}
        onBarcodeScanned={handleScanned}
      />
    </View>
  );
}
