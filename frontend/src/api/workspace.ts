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

export async function issueServiceKey(tenant: string, name: string) {
  const { data } = await api.post<{ api_key: string }>(Endpoints.workspace.ingestionKeys(tenant), { name });
  return data.api_key;
}

export function batchIngestionUrl(tenant: string) {
  return new URL(api.getUri({ url: Endpoints.workspace.batch(tenant) }), window.location.origin).href;
}
