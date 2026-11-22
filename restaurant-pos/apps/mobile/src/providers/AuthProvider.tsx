import { API_ROUTES } from "@restaurant-pos/configuration";
import { loginSchema } from "@restaurant-pos/validation";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, setUnauthorizedHandler } from "@/lib/api";
import { writeOfflineSession } from "@/lib/offlineSession";
import {
  clearTokensAsync,
  hasTokens,
  persistTokensAsync,
  secureTokenStorage,
} from "@/lib/secureTokenStorage";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  username?: string | null;
  role: string;
  permissions?: string[];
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
  signIn: (identifier: string, password: string) => Promise<void>;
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
      // 401 after a failed refresh is definitive: remove stored tokens too, so
      // a restart cannot bounce straight back into a dead session.
      void clearTokensAsync().catch(() => undefined);
      setAuthenticated(false);
      setUser(null);
      void writeOfflineSession(false);
      queryClient.clear();
    });
    return () => {
      setUnauthorizedHandler(() => undefined);
    };
  }, [queryClient]);

  // Restore the profile for an existing session without blocking navigation.
  // ApiClient handles access-token refresh on this request.
  useEffect(() => {
    if (!hasTokens() || initialOfflineAccess) return;
    let active = true;
    void api
      .get<{ user: AuthUser }>(API_ROUTES.auth.me)
      .then((result) => {
        if (active && result?.user) setUser(result.user);
      })
      .catch(() => {
        // A transient outage must not invalidate an otherwise valid session.
      });
    return () => {
      active = false;
    };
  }, [initialOfflineAccess]);

  const value = useMemo<AuthContextValue>(
    () => ({
      authenticated,
      offlineAccess,
      user,
      signIn: async (identifier, password) => {
        const normalizedIdentifier = identifier.trim().toLowerCase();
        const body = normalizedIdentifier.includes("@")
          ? { email: normalizedIdentifier, password }
          : { identifier: normalizedIdentifier, password };
        const parsed = loginSchema.safeParse(body);
        if (!parsed.success) {
          throw new Error(parsed.error.issues[0]?.message ?? "auth.invalid");
        }
        const result = await api.post<LoginResponse>(API_ROUTES.auth.login, parsed.data, {
          skipAuth: true,
        });
        try {
          await persistTokensAsync({
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
            expiresAt: result.expiresAt,
          });
        } catch {
          // Never report success when the restored session would be lost.
          throw new Error("auth.storageUnavailable");
        }
        setUser(result.user ?? null);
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
        const refreshToken = secureTokenStorage.getTokens()?.refreshToken;
        if (refreshToken) {
          try {
            await api.post(
              API_ROUTES.auth.logout,
              { refreshToken },
              { retryOnUnauthorized: false, timeoutMs: 5000 },
            );
          } catch {
            // Clear the local session even when the server is unreachable.
          }
        }
        await clearTokensAsync();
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
