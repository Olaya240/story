import type { AuthUser } from "@story/shared";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/services/api";

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setAuthSession: (user: AuthUser, token: string) => void;
  isAuthenticated: boolean;
  isInitializing: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => window.localStorage.getItem("story-token"));
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = window.localStorage.getItem("story-user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  // isInitializing is true ONLY if we have a stored token but NO cached user
  // (need to call /auth/me to restore the user object from the server).
  // When login() stores both token AND user in localStorage, isInitializing starts false
  // on the next mount, so no /auth/me round-trip is needed.
  const [isInitializing, setIsInitializing] = useState<boolean>(
    () =>
      Boolean(window.localStorage.getItem("story-token")) &&
      !window.localStorage.getItem("story-user")
  );

  useEffect(() => {
    const expireSession = () => {
      initialVerifyDone.current = false;
      window.localStorage.removeItem("story-token");
      window.localStorage.removeItem("story-user");
      setToken(null);
      setUser(null);
      setIsInitializing(false);
    };

    window.addEventListener("story-connect:session-expired", expireSession);
    return () => window.removeEventListener("story-connect:session-expired", expireSession);
  }, []);

  // Guard: run /auth/me at most once per mount.
  // Empty deps [] means this fires only when the component first mounts.
  // login() and register() already verified credentials; they must NOT trigger a
  // second /auth/me call, which is what [token] deps caused previously.
  const initialVerifyDone = useRef(false);
  useEffect(() => {
    if (initialVerifyDone.current) return;
    initialVerifyDone.current = true;

    // No token — nothing to verify
    if (!token) {
      setIsInitializing(false);
      return;
    }

    // User already hydrated from localStorage — skip /auth/me entirely
    if (user) {
      setIsInitializing(false);
      return;
    }

    // Token present but no cached user: verify with server (e.g. stale old session)
    api
      .get<{ user: AuthUser }>("/auth/me")
      .then(({ data }) => {
        if (data?.user) {
          setUser(data.user);
          window.localStorage.setItem("story-user", JSON.stringify(data.user));
        }
      })
      .catch((err) => {
        if (err?.response?.status === 401) {
          window.localStorage.removeItem("story-token");
          window.localStorage.removeItem("story-user");
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        setIsInitializing(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isInitializing,
      isAuthenticated: Boolean(!isInitializing && user && token),
      login: async (email, password) => {
        const { data } = await api.post<{ user: AuthUser; token: string }>("/auth/login", { email, password });
        setUser(data.user);
        setToken(data.token);
        window.localStorage.setItem("story-user", JSON.stringify(data.user));
        window.localStorage.setItem("story-token", data.token);
      },
      setAuthSession: (newUser, newToken) => {
        setUser(newUser);
        setToken(newToken);
        window.localStorage.setItem("story-user", JSON.stringify(newUser));
        window.localStorage.setItem("story-token", newToken);
      },
      logout: async () => {
        // Reset the guard so a subsequent mount (after fresh login) can re-verify if needed
        initialVerifyDone.current = false;
        const tokenToRevoke = token ?? window.localStorage.getItem("story-token");
        setUser(null);
        setToken(null);
        window.localStorage.removeItem("story-user");
        window.localStorage.removeItem("story-token");
        if (tokenToRevoke) {
          try {
            await api.post("/auth/logout", {}, {
              headers: { Authorization: `Bearer ${tokenToRevoke}` }
            });
          } catch {
            // Local logout must still complete if the API is unavailable.
          }
        }
      },
    }),
    [isInitializing, token, user]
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
