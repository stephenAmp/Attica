import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ingestionKeysQuery, listIngestionKeys, revokeServiceKey, type KeyMetadata } from "../../api/ingestionKeys";

import RevokeKeyDialog from "./RevokeKeyDialog";

const columns = {
  status: "Status",
  created_at: "Created",
  id: "Key ID",
  created_by: "Creator ID",
} as const;
type Column = keyof typeof columns;
const options = Object.keys(columns) as Column[];

export default function ActiveIngestionKeys({ tenant }: { tenant: string }) {
  const client = useQueryClient();
  const queryKey = ingestionKeysQuery(tenant);
  const keys = useQuery({ queryKey, queryFn: ({ signal }) => listIngestionKeys(tenant, signal) });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("active");
  const [visible, setVisible] = useState<Column[]>(["status", "created_at"]);
  const [selected, setSelected] = useState<KeyMetadata>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const needle = search.trim().toLowerCase();
  const rows = keys.data?.filter(key =>
    (status === "all" || (key.revoked_at ? "revoked" : "active") === status) &&
    [key.name, key.id, key.created_by].some(value => value.toLowerCase().includes(needle))
  );
  const shown = options.filter(field => visible.includes(field));

  async function revoke() {
    if (!selected || busy) return;
    setBusy(true);
    try {
      await revokeServiceKey(tenant, selected.id);
      await client.cancelQueries({ queryKey });
      client.setQueryData<KeyMetadata[]>(queryKey, current => current?.map(key =>
        key.id === selected.id ? { ...key, revoked_at: new Date().toISOString() } : key
      ));
      setMessage(`Revoked “${selected.name}”.`);
    } catch {
      setMessage("Could not confirm revocation. Check the key’s status before trying again.");
    } finally {
      setSelected(undefined);
      setBusy(false);
      void client.invalidateQueries({ queryKey });
    }
  }

  return <section aria-label="Workspace ingestion keys">
    <div className="key-tools">
      <input type="search" aria-label="Search ingestion keys" placeholder="Search by name, key ID or creator ID"
        value={search} onChange={event => setSearch(event.target.value)} />
      <select aria-label="Key status" value={status} onChange={event => setStatus(event.target.value)}>
        <option value="active">Status: Active</option><option value="revoked">Status: Revoked</option><option value="all">Status: All</option>
      </select>
      <details onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}>
        <summary>Columns</summary>
        <div className="key-options">{options.map(field => <label key={field}>
          <input type="checkbox" checked={visible.includes(field)} onChange={() => setVisible(current =>
            current.includes(field) ? current.filter(value => value !== field) : [...current, field])} />
          {columns[field]}
        </label>)}</div>
      </details>
    </div>
    {keys.isError && <p role="alert">Could not refresh keys. <button onClick={() => keys.refetch()}>Retry</button></p>}
    {keys.isPending && <p role="status">Loading keys…</p>}
    {rows && <div className="key-grid"><table aria-label="Ingestion keys">
      <thead><tr><th scope="col">Name</th>{shown.map(field => <th scope="col" key={field}>{columns[field]}</th>)}<th scope="col">Actions</th></tr></thead>
      <tbody>{rows.map(key => <tr key={key.id}>
        <th scope="row">{key.name}</th>
        {shown.map(field => <td key={field}>{field === "status"
          ? <span className={key.revoked_at ? "key-status revoked" : "key-status"}>{key.revoked_at ? "Revoked" : "Active"}</span>
          : field === "created_at" ? new Date(key.created_at).toLocaleString() : <code>{key[field]}</code>}</td>)}
        <td>{key.revoked_at ? "—" : <button className="key-revoke" aria-label={`Revoke key ${key.name}`}
          onClick={() => { setMessage(""); setSelected(key); }}>Revoke key</button>}</td>
      </tr>)}</tbody>
    </table>{!rows.length && <p style={{ paddingInline: "1rem" }}>{keys.data?.length
      ? "No keys match these filters." : "No ingestion keys yet. Add a key to connect a service."}</p>}</div>}
    <p role="status">{message}</p>
    {selected && <RevokeKeyDialog ingestionKey={selected} busy={busy}
      onDismiss={() => setSelected(undefined)} onConfirm={revoke} />}
  </section>;
}
