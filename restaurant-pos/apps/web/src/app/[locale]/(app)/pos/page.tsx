import { Suspense } from "react";
import PosTerminalEnhanced from "@/components/pos/PosTerminalEnhanced";

export default function POSPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-hidden />}>
      <PosTerminalEnhanced />
    </Suspense>
  );
}
