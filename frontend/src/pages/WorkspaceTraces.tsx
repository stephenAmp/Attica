import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { getTrace, listTraces } from "../api/traces";

export default function WorkspaceTraces({tenant, trace, compact = false, offset = 0}: {tenant: string; trace?: string; compact?: boolean; offset?: number}) {
  const [params] = useSearchParams();
  const filters: Record<string, string> = {};
  for (const field of ["feature", "environment", "release", "start_time", "end_time", "cohort", "has_error"]) {
    const value = params.get(field);
    if (!compact && value) filters[field] = value;
  }
  function traceUrl(page: number, id?: string) {
    const search = new URLSearchParams({ ...filters, view: "traces", offset: String(page) });
    if (id) search.set("trace", id);
    return "?" + search;
  }
  const limit = compact ? 5 : 20;
  const list = useQuery({queryKey: ["workspace-traces",tenant,limit,offset,filters], enabled: !trace,
    queryFn: ({signal}) => listTraces(tenant, limit, offset, signal, filters)});
  const detail = useQuery({queryKey: ["workspace-trace",tenant,trace], enabled: !!trace,
    queryFn: ({signal}) => getTrace(tenant, trace!, signal)});
  const query = trace ? detail : list;
  return(
  <section className="ws-traces">
    <div className="ws-title"><h2>{trace || (compact ? "Recent traces" : "Traces")}</h2>
    {compact && <Link to="?view=traces">View traces →</Link>}{trace && <Link to={traceUrl(offset)}>Back to traces</Link>}</div>
    {query.isPending ? <p role="status">Loading traces…</p> : query.isError ? <button onClick={() => query.refetch()}>Retry loading traces</button>
    : trace && detail.data ? <><ul>{detail.data.calls.map(call => <li key={call.id}><strong>{call.model}</strong><span>{call.status} · {call.latency_ms} ms</span></li>)}</ul>
    {detail.data.outcomes.length > 0 && <><h3>Outcomes</h3><ul>{detail.data.outcomes.map(o => <li key={o.event_id}>{o.name}</li>)}</ul></>}</>
    : <><p>{filters.cohort === "release" ? `${list.data?.total ?? 0} traces containing a failed call · ${filters.release} · ${filters.feature} · ${filters.environment}` : "Activity in the last 24 hours"}</p>{list.data?.traces.length ? <ul>{list.data.traces.map(t => <li key={t.trace_id}>
      <Link to={traceUrl(offset, t.trace_id)}>{t.trace_id}</Link><span>{t.call_count} calls · {t.failure_count} failed</span></li>)}</ul>
    : <p>No traces in this window.</p>}
    {!compact && <div className="ws-pages">{offset > 0 && <Link to={traceUrl(Math.max(0,offset-limit))}>Previous</Link>}
    {offset + limit < (list.data?.total ?? 0) && <Link to={traceUrl(offset+limit)}>Next</Link>}</div>}</>}
  </section>
  );
}
