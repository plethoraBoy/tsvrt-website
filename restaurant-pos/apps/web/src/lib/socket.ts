import { io } from "socket.io-client";

function getAccessToken(): string | undefined {
  try {
    return localStorage.getItem("accessToken") ?? undefined;
  } catch {
    return undefined;
  }
}

let activeBranchId: string | undefined;

export const socket = io("/", {
  autoConnect: false,
  transports: ["websocket", "polling"],
  auth: { token: getAccessToken() },
});

function joinActiveBranch() {
  // Users without a branch assignment (typically admins) operate in
  // "all branches" mode; the backend expands this to every allowed branch.
  const roomId = activeBranchId ?? "all";
  socket.emit("join:branch", roomId);
  socket.emit("join:kitchen", roomId);
}

socket.on("connect", joinActiveBranch);

export function connectSocket(branchId?: string) {
  if (branchId) activeBranchId = branchId;
  socket.auth = { token: getAccessToken() };
  if (!socket.connected) socket.connect();
  else joinActiveBranch();
}

/** Keep the socket handshake token aligned with a refreshed HTTP session. */
export function refreshSocketAuth() {
  socket.auth = { token: getAccessToken() };
  if (socket.connected) {
    socket.disconnect();
    socket.connect();
  }
}
