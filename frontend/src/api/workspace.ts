import { Endpoints } from "../constants/endpoints";
import { api } from "./client";

export interface WorkspaceOverview {
  interactions: number;
  traces: number;
  failed_calls: number;
  tokens: number;
}

export async function getWorkspaceOverview(tenant: string, signal?: AbortSignal) {
  const { data } = await api.get<WorkspaceOverview>(Endpoints.workspace.overview(tenant), { signal });
  return data;
}

export function batchIngestionUrl(tenant: string) {
  return new URL(api.getUri({ url: Endpoints.workspace.batch(tenant) }), window.location.origin).href;
}
