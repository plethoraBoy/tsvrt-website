"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { connectSocket, socket } from "@/lib/socket";
import { queryKeys } from "@/lib/query/keys";

const KITCHEN_EVENTS = ["order:new", "order:updated", "ticket:updated"] as const;

export function useKitchenLiveSync(branchId?: string): boolean {
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(() => socket.connected);

  useEffect(() => {
    const handleConnect = () => {
      setConnected(true);
      connectSocket(branchId);
    };
    const handleDisconnect = () => setConnected(false);
    const invalidate = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.kitchen.all() });
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    KITCHEN_EVENTS.forEach((event) => socket.on(event, invalidate));

    connectSocket(branchId);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      KITCHEN_EVENTS.forEach((event) => socket.off(event, invalidate));
    };
  }, [branchId, queryClient]);

  return connected;
}
