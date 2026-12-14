"use client";
import { useEffect, useState } from "react";

type Props = { title: string; message: string; onCancel: () => void; associatedLabel: string; onConfirm: (deleteAssociated: boolean) => Promise<void> };

export function ConfirmDeleteDialog({ title, message, associatedLabel, onCancel, onConfirm }: Props) {
  const [busy, setBusy] = useState(false);
  const [deleteAssociated, setDeleteAssociated] = useState(false);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !busy) onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);
  const confirm = async () => {
    setBusy(true); setLocked(true); setError("");
    try { await onConfirm(deleteAssociated); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Could not delete. Please try again."); setBusy(false); }
  };
  return <div className="modal-backdrop" role="alertdialog" aria-modal="true" aria-labelledby="delete-dialog-title" style={{ zIndex: 1400 }}><section className="project-modal"><header><div><h2 id="delete-dialog-title">{title}</h2><p>{message}</p></div></header><label style={{ display: "flex", alignItems: "center", gap: 8, padding: "16px 20px", color: "#d8dfda" }}><input type="checkbox" checked={deleteAssociated} disabled={busy || locked} onChange={(event) => setDeleteAssociated(event.target.checked)} />{associatedLabel}</label>{error && <p role="alert" style={{ padding: "12px 20px", color: "#fb7185" }}>{error}</p>}<footer style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}><button type="button" autoFocus disabled={busy} onClick={onCancel}>Cancel</button><button type="button" disabled={busy} onClick={() => void confirm()}>{busy ? "Deleting..." : "Delete"}</button></footer></section></div>;
}
