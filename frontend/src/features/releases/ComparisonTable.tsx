import { Link } from "react-router-dom";
import type { ReleaseComparison, ReleaseMetrics, TraceDrilldown } from "./types";
import { AppPaths } from "../../constants/routes";

const metrics: [keyof ReleaseMetrics, string][] = [
  ["trace_count", "Traces"], ["call_count", "Model calls"],
  ["traces_with_failed_calls", "Traces containing a failed call"],
  ["failed_call_trace_rate", "Share of traces containing a failed call"],
  ["calls_per_trace", "Calls per trace"],
  ["input_tokens_per_trace", "Input tokens per trace"], ["output_tokens_per_trace", "Output tokens per trace"],
  ["input_tokens_per_call", "Input tokens per call"], ["output_tokens_per_call", "Output tokens per call"],
];
const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

function traceLink(tenant: string, drilldown: TraceDrilldown) {
  const params = new URLSearchParams({ view: "traces" });
  for (const [name, value] of Object.entries(drilldown)) params.set(name, String(value));
  return AppPaths.workspace.url(tenant) + "?" + params;
}

export default function ComparisonTable({ comparison: c }: { comparison: ReleaseComparison }) {
  return <section className="rel-results" aria-label="Comparison results">
    <h2>Comparison results</h2>
    {(["baseline", "candidate"] as const).map(side => c[side].trace_count === 0 &&
      <p key={side} className="rel-note">No eligible traces for {c[side + "_release" as "baseline_release" | "candidate_release"]} ({side}). Check the feature, environment and time window.</p>)}
    {c.excluded_ambiguous_traces > 0 && <p className="rel-note">Excluded traces with ambiguous release, feature or environment attribution: {c.excluded_ambiguous_traces}.</p>}
    <div className="rel-scroll" tabIndex={0} role="region" aria-label="Release metrics">
      <table><thead><tr><th scope="col">Metric</th><th scope="col">Baseline<small>{c.baseline_release}</small></th>
        <th scope="col">Candidate<small>{c.candidate_release}</small></th><th scope="col">Change</th></tr></thead>
        <tbody>{metrics.map(([key, label]) => {
          const rate = key === "failed_call_trace_rate";
          const diff = c.change[rate ? "failed_call_trace_rate_pp" : key];
          return <tr key={key}><th scope="row">{label}</th>
            {(["baseline", "candidate"] as const).map(side => {
              const value = c[side][key];
              return <td key={side}>{key === "traces_with_failed_calls" && value !== null && value > 0
                ? <Link aria-label={`Open ${value} ${side} traces containing a failed call`} to={traceLink(c.tenant_id, side === "baseline" ? c.baseline_drilldown : c.candidate_drilldown)}>{number.format(value)}</Link>
                : value === null ? "—" : rate ? number.format(value * 100) + "%" : number.format(value)}</td>;
            })}
            <td>{diff === null ? "—" : (diff > 0 ? "+" : "") + number.format(diff) + (rate ? " percentage points" : "")}</td></tr>;
        })}</tbody></table>
    </div>
  </section>;
}
