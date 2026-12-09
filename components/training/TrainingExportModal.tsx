"use client";
import { useState } from "react";
import type { AnalysisSlide, TrainingPlanLayout } from "@/types/slide";

export function TrainingExportModal({ slides, onCancel, onConfirm }: { slides: AnalysisSlide[]; onCancel: () => void; onConfirm: (ids: string[], layout: TrainingPlanLayout) => void }) {
  const exercises = slides.filter((slide) => slide.content.kind === "training-exercise");
  const [ids, setIds] = useState(() => exercises.map((slide) => slide.id));
  const [layout, setLayout] = useState<TrainingPlanLayout>("session-grid");
  return <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Export training plan"><section className="project-modal training-session-modal"><header><div><span>TRAINING PLAN</span><h2>Export training plan</h2><p>Select the exercises and layout. Up to four exercises will appear on each page.</p></div></header>
    <div className="training-session-fields"><label>Layout<select value={layout} onChange={(event) => setLayout(event.target.value as TrainingPlanLayout)}><option value="session-grid">Two columns</option><option value="overview-grid">Overview</option><option value="timeline">Timeline</option></select></label></div>
    <div className="training-plan-selector modal-plan-selector">{exercises.map((slide) => <label key={slide.id} className="checkbox-field"><input type="checkbox" checked={ids.includes(slide.id)} onChange={() => setIds((current) => current.includes(slide.id) ? current.filter((id) => id !== slide.id) : exercises.filter((item) => current.includes(item.id) || item.id === slide.id).map((item) => item.id))} /> {slide.name}</label>)}</div>
    <footer><button type="button" onClick={onCancel}>Cancel</button><button type="button" className="primary" disabled={!ids.length} onClick={() => onConfirm(ids, layout)}>Continue</button></footer></section></div>;
}
