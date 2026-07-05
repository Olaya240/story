import type { AuthUser } from "@story/shared";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/services/api";

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const stored = window.localStorage.getItem("story-user");
    return stored ? (JSON.parse(stored) as AuthUser) : null;
  });
  const [token, setToken] = useState<string | null>(() => window.localStorage.getItem("story-token"));

  useEffect(() => {
    if (!token) return;
    api
      .get<{ user: AuthUser }>("/auth/me")
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        window.localStorage.removeItem("story-token");
        window.localStorage.removeItem("story-user");
        setToken(null);
        setUser(null);
      });
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      login: async (email, password) => {
        const { data } = await api.post<{ user: AuthUser; token: string }>("/auth/login", { email, password });
        setUser(data.user);
        setToken(data.token);
        window.localStorage.setItem("story-user", JSON.stringify(data.user));
        window.localStorage.setItem("story-token", data.token);
      },
      logout: () => {
        setUser(null);
        setToken(null);
        window.localStorage.removeItem("story-user");
        window.localStorage.removeItem("story-token");
      }
    }),
    [token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
