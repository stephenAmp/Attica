export type Role = "admin" | "developer" | "viewer";

export interface Workspace {
  id: string;
  name: string;
  role: Role;
}

export interface CurrentUser {
  id: string;
  full_name: string;
  email: string;
  workspace: Workspace;
}

export interface LoginCredentials {
  email: string;
  password: string;
}