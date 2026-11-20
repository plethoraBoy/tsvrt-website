"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  parseReceiptMarkers,
  receiptMarkersSnapshot,
  serverReceiptMarkersSnapshot,
  subscribeToReceiptMarkers,
} from "@/lib/inventory/receiving";

export function useReceiptMarkers(): Set<string> {
  const snapshot = useSyncExternalStore(
    subscribeToReceiptMarkers,
    receiptMarkersSnapshot,
    serverReceiptMarkersSnapshot,
  );

  return useMemo(() => parseReceiptMarkers(snapshot), [snapshot]);
}
