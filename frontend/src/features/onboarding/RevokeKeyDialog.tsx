import { useEffect, useRef } from "react";
import type { KeyMetadata } from "../../api/ingestionKeys";

interface Props {
  ingestionKey: KeyMetadata;
  busy: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
}

export default function RevokeKeyDialog({ ingestionKey, busy, onDismiss, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog className="key-dialog" ref={dialog} aria-labelledby="revoke-title" aria-describedby="revoke-warning"
      onCancel={event => { event.preventDefault(); if (!busy) onDismiss(); }}>
      <h2 id="revoke-title">Revoke “{ingestionKey.name}”?</h2>
      <p id="revoke-warning">Services using this key will immediately lose access to send interactions and outcomes. This action is permanent.</p>
      <footer><button autoFocus disabled={busy} onClick={onDismiss}>Cancel</button>
        <button className="key-revoke" disabled={busy} onClick={onConfirm}>{busy ? "Revoking…" : "Revoke key"}</button></footer>
    </dialog>
  );
}
