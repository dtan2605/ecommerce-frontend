"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { identityApi, setAuthInterceptor, setRefreshHandler } from "./api";
import type { User } from "@/types";

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { email: string; password: string; name: string; role?: string }) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

function getStoredTokens(): { access: string; refresh: string } | null {
  if (typeof window === "undefined") return null;
  const access = localStorage.getItem("accessToken");
  const refresh = localStorage.getItem("refreshToken");
  if (!access || !refresh) return null;
  return { access, refresh };
}

function storeTokens(access: string, refresh: string) {
  localStorage.setItem("accessToken", access);
  localStorage.setItem("refreshToken", refresh);
}

function clearTokens() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
}

function decodeToken(token: string): { exp: number } | null {
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const refreshInProgress = useRef<Promise<boolean> | null>(null);

  const refreshTokens = useCallback(async (): Promise<boolean> => {
    const tokens = getStoredTokens();
    if (!tokens) return false;

    if (refreshInProgress.current) return refreshInProgress.current;

    const doRefresh = async (): Promise<boolean> => {
      try {
        const res = await identityApi.refreshToken(tokens.refresh);
        storeTokens(res.accessToken, res.refreshToken);
        return true;
      } catch {
        clearTokens();
        setUser(null);
        return false;
      }
    };

    refreshInProgress.current = doRefresh();
    try {
      return await refreshInProgress.current;
    } finally {
      refreshInProgress.current = null;
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    const tokens = getStoredTokens();
    if (!tokens) {
      setLoading(false);
      return;
    }

    const payload = decodeToken(tokens.access);
    const isExpired = payload ? payload.exp * 1000 < Date.now() : true;

    if (isExpired) {
      const ok = await refreshTokens();
      if (!ok) {
        setLoading(false);
        return;
      }
    }

    try {
      const profile = await identityApi.getProfile();
      setUser(profile);
    } catch {
      // Token may be valid but profile fetch failed transiently — do NOT clear tokens
    }
    setLoading(false);
  }, [refreshTokens]);

  useEffect(() => {
    setAuthInterceptor((req) => {
      const tokens = getStoredTokens();
      if (!tokens) return req;
      return {
        ...req,
        headers: {
          ...req.headers,
          Authorization: `Bearer ${tokens.access}`,
        },
      };
    });
    setRefreshHandler(refreshTokens);
    refreshAuth();
  }, [refreshAuth, refreshTokens]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await identityApi.login({ email, password });
    storeTokens(res.accessToken, res.refreshToken);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (data: { email: string; password: string; name: string }) => {
    const res = await identityApi.register(data);
    storeTokens(res.accessToken, res.refreshToken);
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await identityApi.logout();
    } catch {
      // ignore
    }
    clearTokens();
    setUser(null);
    // Full reload so any admin/seller page content and client state
    // referencing the previous account are fully cleared.
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  }, []);

  const updateProfile = useCallback(async (data: Partial<User>) => {
    const updated = await identityApi.updateProfile(data);
    setUser(updated);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
