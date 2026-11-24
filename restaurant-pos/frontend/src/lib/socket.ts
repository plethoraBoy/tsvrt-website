import { io } from "socket.io-client";

function getAccessToken(): string | undefined {
  try {
    return localStorage.getItem("accessToken") ?? undefined;
  } catch {
    return undefined;
  }
}

let activeBranchId: string | undefined;

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "/";

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  transports: ["websocket", "polling"],
  auth: { token: getAccessToken() },
});

function joinActiveBranch() {
  if (!activeBranchId) return;
  socket.emit("join:branch", activeBranchId);
  socket.emit("join:kitchen", activeBranchId);
}

socket.on("connect", joinActiveBranch);

export function connectSocket(branchId?: string) {
  if (branchId) activeBranchId = branchId;
  socket.auth = { token: getAccessToken() };
  if (!socket.connected) socket.connect();
  else joinActiveBranch();
}
