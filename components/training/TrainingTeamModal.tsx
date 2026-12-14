"use client";
import { useEffect, useState } from "react";
import type { TrainingSessionDetails } from "@/types/slide";
import { TrainingRosterPanel } from "@/components/slides/training/TrainingRosterPanel";

export function TrainingTeamModal({ session, onClose }: { session: TrainingSessionDetails | null; onClose: () => void }) {
  const [teams, setTeams] = useState<string[]>([]);
  const [team, setTeam] = useState(session?.team ?? "");
  const [error, setError] = useState("");
  useEffect(() => { void fetch("/api/training-catalog").then(async (response) => { if (!response.ok) throw new Error("Could not load teams."); return response.json(); }).then((data: { teams?: string[] }) => setTeams(data.teams ?? [])).catch((caught: Error) => setError(caught.message)); }, []);
  const selected: TrainingSessionDetails = { date: session?.date ?? "", season: session?.season ?? "", microcycle: session?.microcycle ?? "", trainingUnit: session?.trainingUnit ?? "", team };
  return <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Team"><section className="project-modal training-session-modal"><header><div><span>TRAINING EXERCISES</span><h2>Team</h2><p>Manage your team and its players.</p></div><button type="button" aria-label="Close" onClick={onClose}>×</button></header><div style={{ overflowY: "auto", padding: 18 }}>
    {error && <p role="alert">{error}</p>}
    <label className="slide-prop-field vertical"><span>Team</span><select value={team} onChange={(event) => setTeam(event.target.value)}><option value="">Select team</option>{[...new Set([...(session?.team ? [session.team] : []), ...teams])].map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
    {team ? <TrainingRosterPanel key={team} session={selected} manageOnly /> : <p>Select a team. Teams can be created when starting a training session.</p>}
  </div><footer><button type="button" onClick={onClose}>Close</button></footer></section></div>;
}
