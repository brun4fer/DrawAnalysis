"use client";
import { useEffect, useState } from "react";
import type { TrainingSessionDetails } from "@/types/slide";
import { TrainingCatalogDeleteDialog, type TrainingCatalogKind } from "@/components/training/TrainingCatalogDeleteDialog";
import { TrainingRosterPanel } from "@/components/slides/training/TrainingRosterPanel";

export function TrainingTeamModal({ session, onClose }: { session: TrainingSessionDetails | null; onClose: () => void }) {
  const [teams, setTeams] = useState<string[]>([]);
  const [team, setTeam] = useState(session?.team ?? "");
  const [seasons, setSeasons] = useState<string[]>([]);
  const [season, setSeason] = useState(session?.season ?? "");
  const [deleting, setDeleting] = useState<{ kind: TrainingCatalogKind; id: string } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { void fetch("/api/training-catalog").then(async (response) => { if (!response.ok) throw new Error("Could not load teams."); return response.json(); }).then((data: { teams?: string[]; seasons?: string[] }) => { const availableTeams = data.teams ?? []; const availableSeasons = data.seasons ?? []; setTeams(availableTeams); setSeasons(availableSeasons); setTeam((current) => availableTeams.includes(current) ? current : ""); setSeason((current) => availableSeasons.includes(current) ? current : ""); }).catch((caught: Error) => setError(caught.message)); }, []);
  const selected: TrainingSessionDetails = { date: session?.date ?? "", season: session?.season ?? "", microcycle: session?.microcycle ?? "", trainingUnit: session?.trainingUnit ?? "", team };
  return <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Team"><section className="project-modal training-session-modal"><header><div><span>TRAINING EXERCISES</span><h2>Team</h2><p>Manage your team and its players.</p></div><button type="button" aria-label="Close" onClick={onClose}>×</button></header><div style={{ overflowY: "auto", padding: 18 }}>
    {error && <p role="alert">{error}</p>}
    <label className="slide-prop-field vertical"><span>Team</span><select value={team} onChange={(event) => setTeam(event.target.value)}><option value="">Select team</option>{teams.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
    {team && <button type="button" onClick={() => setDeleting({ kind: "team", id: team })}>Delete team</button>}
    <label className="slide-prop-field vertical"><span>Season</span><select value={season} onChange={(event) => setSeason(event.target.value)}><option value="">Select season</option>{seasons.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
    {season && <button type="button" onClick={() => setDeleting({ kind: "season", id: season })}>Delete season</button>}
    {team ? <TrainingRosterPanel key={team} session={selected} manageOnly /> : <p>Select a team. Teams can be created when starting a training session.</p>}
  </div><footer><button type="button" onClick={onClose}>Close</button></footer></section>{deleting && <TrainingCatalogDeleteDialog kind={deleting.kind} id={deleting.id} label={deleting.id} onCancel={() => setDeleting(null)} onDeleted={() => { if (deleting.kind === "team") { setTeams((items) => items.filter((item) => item !== deleting.id)); setTeam(""); } else { setSeasons((items) => items.filter((item) => item !== deleting.id)); setSeason(""); } setDeleting(null); }} />}</div>;
}
