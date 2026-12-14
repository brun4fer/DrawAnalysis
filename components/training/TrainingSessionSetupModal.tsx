"use client";
import { useEffect, useState } from "react";
import { TrainingCatalogDeleteDialog, type TrainingCatalogKind } from "@/components/training/TrainingCatalogDeleteDialog";
import type { TrainingSessionDetails } from "@/types/slide";

type Catalog = { seasons: string[]; teams: string[] };
export function TrainingSessionSetupModal({ onCreate, onOpenProjects, onClose }: { onCreate: (session: TrainingSessionDetails) => void; onOpenProjects: () => void; onClose: () => void }) {
  const [session, setSession] = useState<TrainingSessionDetails>({ date: new Date().toISOString().slice(0, 10), season: "", team: "", microcycle: "", trainingUnit: "" });
  const [catalog, setCatalog] = useState<Catalog>({ seasons: [], teams: [] });
  const [newSeason, setNewSeason] = useState("");
  const [newTeam, setNewTeam] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<{ kind: TrainingCatalogKind; id: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  useEffect(() => { void fetch("/api/training-catalog").then(async (response) => { if (!response.ok) throw new Error("Could not load the saved seasons and teams."); const data = await response.json() as Catalog & { syncError?: string }; setCatalog(data); if (data.syncError) setError(data.syncError); }).catch((caught: Error) => setError(caught.message)).finally(() => setLoading(false)); }, []);
  async function add(kind: keyof Catalog, raw: string) {
    const value = raw.trim();
    if (!value) return;
    const existing = catalog[kind].find((item) => item.toLocaleLowerCase() === value.toLocaleLowerCase());
    if (existing) { setSession((current) => ({ ...current, [kind === "seasons" ? "season" : "team"]: existing })); return; }
    setSaving(true); setError("");
    const next = { ...catalog, [kind]: [...catalog[kind], value] };
    try {
      const response = await fetch("/api/training-catalog", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seasons: next.seasons, teams: next.teams, [kind === "seasons" ? "restoreSeasons" : "restoreTeams"]: [value] }) });
      if (!response.ok) throw new Error("Could not save the season or team. Please try again.");
      const data = await response.json() as Catalog & { syncError?: string }; setCatalog(data); if (data.syncError) setError(data.syncError); setSession((current) => ({ ...current, [kind === "seasons" ? "season" : "team"]: value }));
      if (kind === "seasons") setNewSeason(""); else setNewTeam("");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not save."); }
    finally { setSaving(false); }
  }
  const ready = Boolean(session.date && session.season && session.team && session.microcycle.trim() && session.trainingUnit.trim());
  return <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="New training"><section className="project-modal training-session-modal">
    <header><div><span>TRAINING EXERCISES</span><h2>New training session</h2><p>Select a saved season and team, or create them below.</p></div></header>
    {error && <p role="alert" className="training-catalog-error">{error}</p>}
    <div className="training-session-fields">
      <label>Date<input type="date" value={session.date} onChange={(event) => setSession({ ...session, date: event.target.value })} /></label>
      <label>Season<select value={session.season} disabled={loading} onChange={(event) => setSession({ ...session, season: event.target.value })}><option value="">Select season</option>{catalog.seasons.map((item) => <option key={item}>{item}</option>)}</select>{session.season && <button type="button" onClick={() => setDeleting({ kind: "season", id: session.season })}>Delete selected season</button>}<span className="training-catalog-add"><input placeholder="New season" value={newSeason} onChange={(event) => setNewSeason(event.target.value)} /><button type="button" disabled={saving || loading || !newSeason.trim()} onClick={() => void add("seasons", newSeason)}>Add</button></span></label>
      <label>Team<select value={session.team} disabled={loading} onChange={(event) => setSession({ ...session, team: event.target.value })}><option value="">Select team</option>{catalog.teams.map((item) => <option key={item}>{item}</option>)}</select>{session.team && <button type="button" onClick={() => setDeleting({ kind: "team", id: session.team! })}>Delete selected team</button>}<span className="training-catalog-add"><input placeholder="New team" value={newTeam} onChange={(event) => setNewTeam(event.target.value)} /><button type="button" disabled={saving || loading || !newTeam.trim()} onClick={() => void add("teams", newTeam)}>Add</button></span></label>
      <label>Microcycle<input inputMode="numeric" placeholder="e.g. 4" value={session.microcycle} onChange={(event) => setSession({ ...session, microcycle: event.target.value })} /></label>
      <label>Training unit<input inputMode="numeric" placeholder="e.g. 2" value={session.trainingUnit} onChange={(event) => setSession({ ...session, trainingUnit: event.target.value })} /></label>
    </div>
    <footer><button type="button" onClick={onOpenProjects}>Open saved projects</button><button type="button" onClick={onClose}>Cancel</button><button type="button" className="primary" disabled={!ready || loading || saving} onClick={() => onCreate(session)}>Create training</button></footer>
  </section>{deleting && <TrainingCatalogDeleteDialog kind={deleting.kind} id={deleting.id} label={deleting.id} onCancel={() => setDeleting(null)} onDeleted={() => { if (deleting.kind === "season") { setCatalog((current) => ({ ...current, seasons: current.seasons.filter((item) => item !== deleting.id) })); setSession((current) => ({ ...current, season: "" })); } else { setCatalog((current) => ({ ...current, teams: current.teams.filter((item) => item !== deleting.id) })); setSession((current) => ({ ...current, team: "" })); } setDeleting(null); }} />}</div>;
}
