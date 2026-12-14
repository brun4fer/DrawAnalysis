"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useEditorStore } from "@/store/useEditorStore";
import type { TrainingExerciseObject, TrainingRosterPlayer, TrainingSessionDetails } from "@/types/slide";
import { createId } from "@/utils/id";
import { createTrainingExerciseObject } from "@/lib/training-exercise";

const blank = { name: "", number: "", position: "", photo: "" };

async function preparePhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/") || file.size > 12 * 1024 * 1024) throw new Error("Choose an image smaller than 12 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const ratio = Math.min(1, 256 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio)); canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not process the photo.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", .78);
  } finally { bitmap.close(); }
}

export function TrainingRosterPanel({ session, onSessionChange, onAddPlayer, manageOnly = false }: { session?: TrainingSessionDetails | null; onSessionChange?: (s: TrainingSessionDetails) => void; onAddPlayer?: (object: TrainingExerciseObject) => void; manageOnly?: boolean }) {
  const slides = useEditorStore((state) => state.slides);
  const updateSlide = useEditorStore((state) => state.updateSlide);
  const [players, setPlayers] = useState<TrainingRosterPlayer[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => { void fetch("/api/training-catalog").then(async (r) => { if (!r.ok) throw new Error("Could not load players."); return r.json(); }).then((data: { players?: TrainingRosterPlayer[]; syncError?: string }) => { setPlayers(Array.isArray(data.players) ? data.players : []); if (data.syncError) setError(data.syncError); }).catch((e: Error) => setError(e.message)); }, []);
  const roster = useMemo(() => players.filter((p) => p.team === session?.team && !p.archived), [players, session?.team]);
  const drawn = useMemo(() => new Set(slides.flatMap((slide) => slide.content.kind === "training-exercise" ? slide.content.objects.flatMap((object) => object.type === "player" && object.playerId ? [object.playerId] : []) : [])), [slides]);
  const selected = session?.participantIds ?? roster.filter((p) => drawn.has(p.id)).map((p) => p.id);
  const save = async () => {
    if (!session?.team || !form.name.trim()) return;
    if (form.number.trim() && (!/^\d+$/.test(form.number.trim()) || Number(form.number) > 999)) { setError("The player number must be between 0 and 999."); return; }
    if (roster.some((p) => p.id !== editing && p.name.trim().toLocaleLowerCase() === form.name.trim().toLocaleLowerCase())) { setError("A player with this name already exists in this team."); return; }
    const player: TrainingRosterPlayer = { ...form, name: form.name.trim(), id: editing || createId(), team: session.team };
    setSaving(true); setError("");
    try {
      const current = await fetch("/api/training-catalog"); if (!current.ok) throw new Error("Could not load the roster.");
      const catalog = await current.json() as { seasons: string[]; teams: string[]; players?: TrainingRosterPlayer[]; catalogVersion: number | null };
      const next = [...(catalog.players ?? []).filter((p) => p.id !== player.id), player];
      const response = await fetch("/api/training-catalog", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seasons: catalog.seasons, teams: catalog.teams, catalogVersion: catalog.catalogVersion, players: next }) });
      if (!response.ok) throw new Error("Could not save the player.");
      const saved = await response.json() as { syncError?: string };
      if (saved.syncError) setError(saved.syncError);
      setPlayers(next);
      if (editing) for (const slide of slides) {
        if (slide.content.kind !== "training-exercise" || !slide.content.objects.some((object) => object.playerId === player.id)) continue;
        updateSlide(slide.id, { content: { ...slide.content, objects: slide.content.objects.map((object) => object.playerId === player.id ? { ...object, label: player.name, playerNumber: player.number, playerPhoto: player.photo } : object) } });
      }
      setForm(blank); setEditing(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save the player."); }
    finally { setSaving(false); }
  };
  if (!session?.team) return null;
  const addPlayer = (p: TrainingRosterPlayer) => {
    onAddPlayer?.({ ...createTrainingExerciseObject("player"), playerId: p.id, playerNumber: p.number, label: p.name, playerPhoto: p.photo, showPlayerPhoto: false });
    if (session.participantIds && !selected.includes(p.id)) onSessionChange?.({ ...session, participantIds: [...selected, p.id] });
  };
  const archive = async (player: TrainingRosterPlayer) => {
    if (!window.confirm(`Remove ${player.name} from the team? Existing exercises will be preserved.`)) return;
    try {
      const current = await fetch("/api/training-catalog"); if (!current.ok) throw new Error("Could not load players.");
      const catalog = await current.json() as { seasons: string[]; teams: string[]; players?: TrainingRosterPlayer[]; catalogVersion: number | null };
      const next = (catalog.players ?? []).map((p) => p.id === player.id ? { ...p, archived: true } : p);
      const result = await fetch("/api/training-catalog", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seasons: catalog.seasons, teams: catalog.teams, catalogVersion: catalog.catalogVersion, players: next }) });
      if (!result.ok) throw new Error("Could not remove the player.");
      const saved = await result.json() as { syncError?: string };
      if (saved.syncError) setError(saved.syncError);
      setPlayers(next);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not remove the player."); }
  };
  return <section className="property-section slide-content-properties"><h3>PLAYERS - {session.team}</h3>
    <p className="property-help">{manageOnly ? "Manage the players in this team." : "Select a player to add them to the exercise."}</p>
    {error && <p role="alert">{error}</p>}
    {roster.length ? roster.map((p) => <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 6, margin: "6px 0" }}><button type="button" className="report-add-property" style={{ flex: 1 }} onClick={() => { if (!manageOnly) addPlayer(p); }} disabled={manageOnly}>{p.name}{p.number ? ` - ${p.number}` : ""}{p.position ? ` - ${p.position}` : ""}</button><button type="button" onClick={() => { setEditing(p.id); setForm({ name: p.name, number: p.number || "", position: p.position || "", photo: p.photo || "" }); }}>Edit</button>{manageOnly && <button type="button" onClick={() => void archive(p)}>Remove</button>}</div>) : <p className="property-help">No players registered for this team.</p>}
    <details open={!!editing || undefined}><summary>{editing ? "Edit player" : "+ Register a new player"}</summary>
      <label className="slide-prop-field vertical"><span>Name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
      <label className="slide-prop-field vertical"><span>Number</span><input value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} /></label>
      <label className="slide-prop-field vertical"><span>Position</span><input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /></label>
      <label className="slide-prop-field vertical"><span>Photo</span><input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) void preparePhoto(file).then((photo) => setForm((v) => ({ ...v, photo }))).catch((err: Error) => setError(err.message)); }} /></label>
      {form.photo && <><Image unoptimized src={form.photo} alt="Player preview" width={40} height={40} style={{ borderRadius: "50%", objectFit: "cover" }} /><button type="button" onClick={() => setForm((value) => ({ ...value, photo: "" }))}>Remove photo</button></>}
      <button type="button" className="report-add-property" disabled={saving || !form.name.trim()} onClick={() => void save()}>{editing ? "Update player" : "Register player"}</button>
      {editing && <button type="button" onClick={() => { setEditing(null); setForm(blank); }}>Cancel</button>}
    </details>
  </section>;
}
