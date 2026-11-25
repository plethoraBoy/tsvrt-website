import { create } from "zustand";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  username?: string | null;
  role: string;
  branchId?: string;
  branchName?: string;
  /** Effective permissions returned by /api/auth/login and /api/auth/me. */
  permissions?: string[];
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  setAuth: (user: AuthUser, at: string, rt: string) => void;
  setTokens: (at: string, rt: string) => void;
  updateUser: (user: AuthUser) => void;
  logout: () => void;
  reset: () => void;
}

function readStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem("user") || "null") as AuthUser | null;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: readStoredUser(),
  accessToken: typeof window !== "undefined" ? localStorage.getItem("accessToken") : null,
  refreshToken: typeof window !== "undefined" ? localStorage.getItem("refreshToken") : null,
  setAuth: (user, at, rt) => {
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("accessToken", at);
    localStorage.setItem("refreshToken", rt);
    set({ user, accessToken: at, refreshToken: rt });
  },
  setTokens: (at, rt) => {
    localStorage.setItem("accessToken", at);
    localStorage.setItem("refreshToken", rt);
    set({ accessToken: at, refreshToken: rt });
  },
  updateUser: (user) => {
    localStorage.setItem("user", JSON.stringify(user));
    set({ user });
  },
  logout: () => {
    localStorage.removeItem("user");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    set({ user: null, accessToken: null, refreshToken: null });
  },
  reset: () => {
    useAuthStore.getState().logout();
  },
}));
