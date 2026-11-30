import { Endpoints } from "../constants/endpoints";
import { api } from "./client";

type Summary = { trace_id: string; call_count: number; failure_count: number; last_activity: string };
type Trace = { calls: {id: string; model: string; status: string; latency_ms: number}[]; outcomes: {event_id: string; name: string}[] };

export async function getTrace(tenant: string, trace: string, signal?: AbortSignal) {
  const { data } = await api.get<Trace>(Endpoints.traces.detail(tenant, trace), { signal });
  return data;
}

export async function listTraces(tenant: string, limit: number, offset: number, signal?: AbortSignal, filters?: Record<string, string>) {
  const { data } = await api.get<{ total: number; traces: Summary[] }>(
    Endpoints.traces.list(tenant), { params: { ...filters, limit, offset }, signal },
  );
  return data;
}
