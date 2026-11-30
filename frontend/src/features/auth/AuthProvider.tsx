import {
  type ReactNode,
} from "react";

import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import axios from "axios";
import { AuthContext } from "./useAuth";

import {
  login as loginRequest,
  logout as logoutRequest,
  getCurrentUser,
} from "../../api/auth";

import type {
  CurrentUser,
  LoginCredentials,
} from "./types";


const AUTH_QUERY_KEY = ["auth", "me"] as const;


export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const queryClient = useQueryClient();

  const auth = useQuery({
    queryKey: AUTH_QUERY_KEY,

    queryFn: async ({ signal }) => {
      try {
        return await getCurrentUser(signal);
      } catch (error) {
        if (
          axios.isAxiosError(error) &&
          error.response?.status === 401
        ) {
          return null;
        }

        throw error;
      }
    },

    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const accessDenied = axios.isAxiosError(auth.error) && auth.error.response?.status === 403;

  async function login(credentials: LoginCredentials) {
    const user = await loginRequest(credentials);

    await updateSession(user);

    return user;
  }

  async function logout() {
    try {
      await logoutRequest();
    } catch (error) {
      if (
        !axios.isAxiosError(error) ||
        error.response?.status !== 401
      ) {
        throw error;
      }
    }

    await updateSession(null);
  }

  async function updateSession(user: CurrentUser | null) {
    await queryClient.cancelQueries();
    // Keep the session query attached to AuthProvider while clearing workspace data.
    queryClient.removeQueries({ predicate: query => query.queryKey[0] !== AUTH_QUERY_KEY[0] });
    queryClient.getMutationCache().clear();
    queryClient.setQueryData(AUTH_QUERY_KEY, user);
  }

  return (
    <AuthContext.Provider
      value={{
        user: accessDenied ? null : auth.data ?? null,
        isLoading: auth.isPending,
        isError: auth.isError && !accessDenied,
        accessDenied,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
