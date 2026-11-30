import { Endpoints } from "../constants/endpoints";
import { api } from "./client";

export interface KeyMetadata {
  id: string;
  name: string;
  created_at: string;
  created_by: string;
  revoked_at: string | null;
}

export const ingestionKeysQuery = (tenant: string) => ["ingestion-keys", tenant] as const;

export async function listIngestionKeys(tenant: string, signal?: AbortSignal) {
  const { data } = await api.get<KeyMetadata[]>(Endpoints.workspace.ingestionKeys(tenant), { signal });
  return data;
}

export async function issueServiceKey(tenant: string, name: string) {
  const { data } = await api.post<KeyMetadata & { api_key: string }>(Endpoints.workspace.ingestionKeys(tenant), { name });
  return { id: data.id, secret: data.api_key };
}

export async function revokeServiceKey(tenant: string, id: string) {
  await api.delete(`${Endpoints.workspace.ingestionKeys(tenant)}/${encodeURIComponent(id)}`);
}
