import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { useReleaseComparison } from "../features/releases/useReleaseComparison";
import type { ReleaseFilters } from "../features/releases/types";
import ComparisonTable from "../features/releases/ComparisonTable";
import illustration from "../assets/doodle-clumsy.svg";
import "./Releases.css";

const fields = {
  baseline_release: "Baseline release", candidate_release: "Candidate release",
  feature: "Feature", environment: "Environment", start_time: "From (UTC)", end_time: "Until (UTC)",
};
type Field = keyof ReleaseFilters;
const names = Object.keys(fields) as Field[];
const isDate = (field: Field) => field === "start_time" || field === "end_time";

function ComparisonForm({ filters, apply }: { filters: ReleaseFilters; apply: (filters: ReleaseFilters) => void }) {
  const [error, setError] = useState("");
  const [now] = useState(() => Date.now());
  function dateValue(field: Field) {
    const timestamp = filters[field] ? Date.parse(filters[field]) : now - (field === "start_time" ? 7 * 86400000 : 0);
    return Number.isFinite(timestamp) ? new Date(timestamp).toISOString().slice(0, 23) : "";
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = { ...filters };
    for (const name of names) {
      const value = String(data.get(name) ?? "").trim();
      if (!value) { setError(`Enter a value for ${fields[name]}.`); return; }
      values[name] = isDate(name) ? new Date(value + "Z").toISOString() : value;
    }
    if (values.baseline_release === values.candidate_release) { setError("Choose two different releases."); return; }
    if (values.start_time >= values.end_time) { setError("The end of the window must come after the start."); return; }
    setError("");
    apply(values);
  }
  return <form className="rel-form" onSubmit={submit}>
    <h2>Comparison settings</h2>
    <div className="rel-fields">{names.map(name => <label key={name}>{fields[name]}
      <input name={name} type={isDate(name) ? "datetime-local" : "text"} required
        step={isDate(name) ? "any" : undefined}
        defaultValue={isDate(name) ? dateValue(name) : filters[name]}
        placeholder={{ baseline_release: "e.g. v1.0", candidate_release: "e.g. v1.1", feature: "e.g. support", environment: "e.g. production", start_time: "", end_time: "" }[name]} />
    </label>)}</div>
    <div className="rel-actions"><small>Includes traces that started within this window.</small>
      <button className="ws-primary" type="submit">Compare releases</button></div>
    {error && <p role="alert">{error}</p>}
  </form>;
}

export default function ReleasesPage({ tenant }: { tenant: string }) {
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(names.map(name => [name, params.get(name) || ""])) as unknown as ReleaseFilters;
  const query = useReleaseComparison(tenant, filters);
  return <section className="releases">
    <header className="rel-header"><div><h1>Releases</h1><p>Compare reliability and token usage across two releases of the same feature.</p></div>
      <img src={illustration} alt="" /></header>
    <ComparisonForm key={params.toString()} filters={filters} apply={values => setParams({ ...values })} />
    {query.data && <ComparisonTable comparison={query.data} />}
    {query.isFetching && <p role="status">Loading comparison…</p>}
    {query.isError && <p role="alert">Could not load the comparison. <button onClick={() => query.refetch()}>Retry</button></p>}
    {!query.isEnabled && names.some(name => params.has(name)) && <p role="status">Check the comparison settings and apply a valid release pair and time window.</p>}
  </section>;
}
