import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getTrace, listTraces } from "../api/traces";

export default function WorkspaceTraces({tenant, trace, compact = false, offset = 0}: {tenant: string; trace?: string; compact?: boolean; offset?: number}) {
  const limit = compact ? 5 : 20;
  const list = useQuery({queryKey: ["workspace-traces",tenant,limit,offset], enabled: !trace,
    queryFn: ({signal}) => listTraces(tenant, limit, offset, signal)});
  const detail = useQuery({queryKey: ["workspace-trace",tenant,trace], enabled: !!trace,
    queryFn: ({signal}) => getTrace(tenant, trace!, signal)});
  const query = trace ? detail : list;
  return(
  <section className="ws-traces">
    <div className="ws-title"><h2>{trace || (compact ? "Recent traces" : "Traces")}</h2>
    {compact && <Link to="?view=traces">View traces →</Link>}{trace && <Link to="?view=traces">Back to traces</Link>}</div>
    {query.isPending ? <p role="status">Loading traces…</p> : query.isError ? <button onClick={() => query.refetch()}>Retry loading traces</button>
    : trace && detail.data ? <><ul>{detail.data.calls.map(call => <li key={call.id}><strong>{call.model}</strong><span>{call.status} · {call.latency_ms} ms</span></li>)}</ul>
    {detail.data.outcomes.length > 0 && <><h3>Outcomes</h3><ul>{detail.data.outcomes.map(o => <li key={o.event_id}>{o.name}</li>)}</ul></>}</>
    : <><p>Activity in the last 24 hours</p>{list.data?.traces.length ? <ul>{list.data.traces.map(t => <li key={t.trace_id}>
      <Link to={"?view=traces&trace=" + encodeURIComponent(t.trace_id)}>{t.trace_id}</Link><span>{t.call_count} calls · {t.failure_count} failed</span></li>)}</ul>
    : <p>No traces in this window.</p>}
    {!compact && <div className="ws-pages">{offset > 0 && <Link to={`?view=traces&offset=${Math.max(0,offset-limit)}`}>Previous</Link>}
    {offset + limit < (list.data?.total ?? 0) && <Link to={`?view=traces&offset=${offset+limit}`}>Next</Link>}</div>}</>}
  </section>
  );
}
