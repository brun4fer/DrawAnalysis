"use client";
import { useRef } from "react";
import { ConfirmDeleteDialog } from "@/components/ui/ConfirmDeleteDialog";

export type TrainingCatalogKind = "player" | "season" | "team";

export function TrainingCatalogDeleteDialog({ kind, id, label, onCancel, onDeleted }: { kind: TrainingCatalogKind; id: string; label: string; onCancel: () => void; onDeleted: () => void }) {
  const operationId = useRef<string | null>(null);
  const confirm = async (deleteAssociated: boolean) => {
    operationId.current ??= crypto.randomUUID();
    const response = await fetch("/api/training-catalog/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, id, deleteAssociated, operationId: operationId.current }) });
    const result = await response.json().catch(() => null) as { error?: string } | null;
    if (!response.ok) throw new Error(result?.error || "Could not delete the item. Please try again.");
    onDeleted();
  };
  return <ConfirmDeleteDialog title={`Delete ${label}?`} message="Remove this item from Training Exercises and Live Training? If the option below is not selected, the existing history is retained. The account itself is never deleted." associatedLabel={kind === "player" ? "Also delete this player's recorded actions, participations and exercise references" : "Also delete associated training records and saved projects, including their recorded actions (cloud video files are retained)"} onCancel={onCancel} onConfirm={confirm} />;
}
