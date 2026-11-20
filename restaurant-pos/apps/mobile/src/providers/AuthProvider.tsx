import { API_ROUTES } from "@restaurant-pos/configuration";
import { loginSchema } from "@restaurant-pos/validation";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, setUnauthorizedHandler } from "@/lib/api";
import { writeOfflineSession } from "@/lib/offlineSession";
import { hasTokens, secureTokenStorage } from "@/lib/secureTokenStorage";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  branchId?: string | null;
  branchName?: string | null;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt?: string;
  user: AuthUser;
}

interface AuthContextValue {
  authenticated: boolean;
  offlineAccess: boolean;
  user: AuthUser | null;
  signIn: (email: string, password: string) => Promise<void>;
  signInOffline: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  initialOfflineAccess = false,
}: {
  children: ReactNode;
  initialOfflineAccess?: boolean;
}) {
  const queryClient = useQueryClient();
  const [authenticated, setAuthenticated] = useState(() => hasTokens() || initialOfflineAccess);
  const [offlineAccess, setOfflineAccess] = useState(initialOfflineAccess);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthenticated(false);
      setUser(null);
      queryClient.clear();
    });
    return () => {
      setUnauthorizedHandler(() => undefined);
    };
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      authenticated,
      offlineAccess,
      user,
      signIn: async (email, password) => {
        const parsed = loginSchema.safeParse({ email, password });
        if (!parsed.success) {
          throw new Error(parsed.error.issues[0]?.message ?? "auth.invalid");
        }
        const result = await api.post<LoginResponse>(
          API_ROUTES.auth.login,
          parsed.data,
          { skipAuth: true },
        );
        secureTokenStorage.setTokens({
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          expiresAt: result.expiresAt,
        });
        setUser(result.user);
        setOfflineAccess(false);
        void writeOfflineSession(false);
        setAuthenticated(true);
      },
      signInOffline: async () => {
        setOfflineAccess(true);
        setAuthenticated(true);
        await writeOfflineSession(true);
      },
      signOut: async () => {
        secureTokenStorage.clear();
        setUser(null);
        setAuthenticated(false);
        setOfflineAccess(false);
        await writeOfflineSession(false);
        queryClient.clear();
      },
    }),
    [authenticated, offlineAccess, user, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
