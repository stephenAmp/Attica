import { api } from "./client";
import { Endpoints } from "../constants/endpoints";

import type {
  CurrentUser,
  LoginCredentials,
} from "../features/auth/types";


export async function login(credentials: LoginCredentials) {
  const { data } = await api.post<CurrentUser>(
    Endpoints.auth.login,
    credentials,
  );

  return data;
}


export async function getCurrentUser(signal?: AbortSignal) {
  const { data } = await api.get<CurrentUser>(
    Endpoints.auth.me,
    { signal },
  );

  return data;
}


export async function logout() {
  await api.post(Endpoints.auth.logout);
}