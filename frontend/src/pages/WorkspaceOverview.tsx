import { Link } from "react-router-dom";
import type { WorkspaceOverview as OverviewMetrics } from "../api/workspace";
import WorkspaceTraces from "./WorkspaceTraces";

interface Props {
  tenant: string;
  workspaceName: string;
  metrics: OverviewMetrics;
}

export default function WorkspaceOverview({ tenant, workspaceName, metrics }: Props) {
  const totals = {
    Interactions: metrics.interactions,
    Traces: metrics.traces,
    "Failed calls": metrics.failed_calls,
    "Reported tokens": metrics.tokens,
  };

  return (
    <>
      <header className="ws-intro">
        <div>
          <h1>{workspaceName}</h1>
          <p>Usage and reliability across all recorded interactions.</p>
        </div>
      </header>
      <dl className="ws-metrics">
        {Object.entries(totals).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value.toLocaleString()}</dd>
          </div>
        ))}
      </dl>
      {metrics.interactions === 0 ? (
        <section>
          <h2>No interactions yet</h2>
          <p>Connect a service to see its usage and traces here.</p>
          <Link to="?view=setup">Open Integration</Link>
        </section>
      ) : (
        <WorkspaceTraces tenant={tenant} compact />
      )}
    </>
  );
}
