import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { authService } from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    async function hydrateUser() {
      const token = localStorage.getItem("token");
      if (!token) {
        setIsCheckingAuth(false);
        return;
      }

      try {
        const response = await authService.me();
        setUser(response.data);
      } catch (error) {
        localStorage.removeItem("token");
        setUser(null);
      } finally {
        setIsCheckingAuth(false);
      }
    }

    hydrateUser();
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isCheckingAuth,
      setUser,
      saveSession: (authPayload) => {
        localStorage.setItem("token", authPayload.token);
        setUser(authPayload.user);
      },
      logout: () => {
        localStorage.removeItem("token");
        setUser(null);
      }
    }),
    [user, isCheckingAuth]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
