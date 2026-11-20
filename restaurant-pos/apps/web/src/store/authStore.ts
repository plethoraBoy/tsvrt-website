import { create } from "zustand";

interface User { id: string; name: string; email: string; role: string; branchId?: string; branchName?: string; }
interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  setAuth: (user: User, at: string, rt: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: typeof window !== "undefined" ? JSON.parse(localStorage.getItem("user") || "null") : null,
  accessToken: typeof window !== "undefined" ? localStorage.getItem("accessToken") : null,
  refreshToken: typeof window !== "undefined" ? localStorage.getItem("refreshToken") : null,
  setAuth: (user, at, rt) => {
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("accessToken", at);
    localStorage.setItem("refreshToken", rt);
    set({ user, accessToken: at, refreshToken: rt });
  },
  logout: () => {
    localStorage.removeItem("user"); localStorage.removeItem("accessToken"); localStorage.removeItem("refreshToken");
    set({ user: null, accessToken: null, refreshToken: null });
  },
}));