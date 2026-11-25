"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { connectSocket, socket } from "@/lib/socket";
import { queryKeys } from "@/lib/query/keys";

export type PosSyncState = "connecting" | "online" | "offline";

/**
 * Keeps POS lists aligned with the kitchen and order streams. The socket is a
 * shared singleton owned by the shell; this hook only subscribes and reports
 * its real connection state.
 */
export function usePosLiveSync(branchId?: string): PosSyncState {
  const queryClient = useQueryClient();
  const [state, setState] = useState<PosSyncState>("connecting");

  useEffect(() => {
    const update = () => {
      setState(navigator.onLine && socket.connected ? "online" : "offline");
    };
    const refreshOperations = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.reports.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.all() });
      update();
    };

    connectSocket(branchId);
    socket.on("connect", refreshOperations);
    socket.on("disconnect", update);
    socket.on("connect_error", update);
    socket.on("order:new", refreshOperations);
    socket.on("order:updated", refreshOperations);
    socket.on("ticket:updated", refreshOperations);
    socket.on("item:updated", refreshOperations);
    window.addEventListener("online", refreshOperations);
    window.addEventListener("offline", update);
    update();

    return () => {
      socket.off("connect", refreshOperations);
      socket.off("disconnect", update);
      socket.off("connect_error", update);
      socket.off("order:new", refreshOperations);
      socket.off("order:updated", refreshOperations);
      socket.off("ticket:updated", refreshOperations);
      socket.off("item:updated", refreshOperations);
      window.removeEventListener("online", refreshOperations);
      window.removeEventListener("offline", update);
    };
  }, [branchId, queryClient]);

  return state;
}
