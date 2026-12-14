"use client";
import { useEffect, useMemo, useState } from "react";
import type { AnalysisSlide, TrainingRosterPlayer, TrainingSessionDetails } from "@/types/slide";

export function TrainingParticipantsModal({ session, slides, onCancel, onConfirm }: { session: TrainingSessionDetails; slides: AnalysisSlide[]; onCancel: () => void; onConfirm: (session: TrainingSessionDetails) => void }) {
  const [players, setPlayers] = useState<TrainingRosterPlayer[]>([]);
  const [selected, setSelected] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const drawn = useMemo(() => new Set(slides.flatMap((slide) => slide.content.kind === "training-exercise" ? slide.content.objects.flatMap((object) => object.type === "player" && object.playerId ? [object.playerId] : []) : [])), [slides]);
  useEffect(() => { void fetch("/api/training-catalog").then(async (r) => { if (!r.ok) throw new Error("Could not load players. Try again."); return r.json(); }).then((data: { players?: TrainingRosterPlayer[] }) => { const roster = (data.players || []).filter((p) => p.team === session.team); setPlayers(roster); setSelected(session.participantIds ?? roster.filter((p) => drawn.has(p.id)).map((p) => p.id)); }).catch((e: Error) => setError(e.message)); }, [session, drawn]);
  return <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm training participants"><section className="project-modal training-session-modal"><header><div><span>TRAINING EXERCISES</span><h2>Confirm training participants</h2><p>Players used in the exercises are preselected. Adjust the list before saving.</p></div></header>
    {error ? <p role="alert">{error}</p> : selected === null ? <p>Loading players…</p> : players.length === 0 ? <p>No registered players for this team. You can add players in the exercise panel.</p> : <div className="training-session-fields">{players.map((p) => <label key={p.id}><span><input type="checkbox" checked={selected.includes(p.id)} onChange={(e) => setSelected(e.target.checked ? [...selected, p.id] : selected.filter((id) => id !== p.id))} /> {p.name}{p.number ? ` · ${p.number}` : ""}</span></label>)}</div>}
    <footer><button type="button" onClick={onCancel}>Cancel</button><button type="button" className="primary" disabled={selected === null || !!error} onClick={() => onConfirm(players.length === 0 && session.participantIds === undefined ? session : { ...session, participantIds: selected ?? [] })}>Confirm and save</button></footer>
  </section></div>;
}
