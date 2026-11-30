import { createContext, useContext } from "react";
import type { CurrentUser, LoginCredentials } from "./types";

interface AuthContextType {
  user: CurrentUser | null;
  isLoading: boolean;
  isError: boolean;
  accessDenied: boolean;
  login: (credentials: LoginCredentials) => Promise<CurrentUser>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within AuthProvider"
    );
  }

  return context;
}
