"use client";

import { useMemo, useRef } from "react";
import { useEditorStore } from "@/store/useEditorStore";
import type { AnalysisSlide, TrainingExerciseObject, TrainingExerciseSlideContent, TrainingPlanSlideContent, TrainingSessionDetails } from "@/types/slide";
import { clampPitchPosition, curvedZigzagPath } from "@/lib/training-exercise";
import styles from "./TrainingExerciseSlide.module.css";
import { TRAINING_BALL_PNG } from "@/lib/training-ball";

interface ExerciseProps {
  content: TrainingExerciseSlideContent;
  interactive?: boolean;
  onChange?: (content: TrainingExerciseSlideContent) => void;
  miniature?: boolean;
  session?: TrainingSessionDetails | null;
}

type DragState = { id: string; originX: number; originY: number; startX: number; startY: number; width: number; height: number; fontSize: number; type: TrainingExerciseObject["type"]; rotation: number; resize: boolean; rotate: boolean; startAngle: number };

export function TrainingExerciseSlide({ content, interactive = false, onChange, miniature = false, session }: ExerciseProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const select = (id?: string) => onChange?.({ ...content, selectedObjectId: id });
  const update = (id: string, patch: Partial<TrainingExerciseObject>) => onChange?.({ ...content, objects: content.objects.map((object) => object.id === id ? { ...object, ...patch } : object) });
  const beginDrag = (event: React.PointerEvent<SVGElement>, object: TrainingExerciseObject, resize = false, rotate = false) => {
    if (!interactive) return;
    event.stopPropagation();
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    select(object.id);
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return;
    const center = new DOMPoint(object.x, Math.min(54.25, object.y)).matrixTransform(matrix);
    const startAngle = Math.atan2(event.clientY - center.y, event.clientX - center.x);
    dragRef.current = { rotate, startAngle, id: object.id, originX: object.x, originY: Math.min(54.25, object.y), startX: event.clientX, startY: event.clientY, width: object.width, height: object.height, fontSize: object.fontSize ?? 3, type: object.type, rotation: object.rotation ?? 0, resize };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!drag || !rect) return;
    const scale = svgRef.current?.getScreenCTM();
    if (!scale) return;
    const dx = (event.clientX - drag.startX) / scale.a;
    const dy = (event.clientY - drag.startY) / scale.d;
    if (drag.rotate) {
      const center = new DOMPoint(drag.originX, drag.originY).matrixTransform(scale);
      const angle = Math.atan2(event.clientY - center.y, event.clientX - center.x);
      update(drag.id, { rotation: Math.round(drag.rotation + (angle - drag.startAngle) * 180 / Math.PI) });
    } else if (drag.resize) {
      const radians = -drag.rotation * Math.PI / 180;
      const localX = dx * Math.cos(radians) - dy * Math.sin(radians);
      const localY = dx * Math.sin(radians) + dy * Math.cos(radians);
      if (drag.type === "text") update(drag.id, { fontSize: Math.max(1, Math.min(15, drag.fontSize + localX / 3)) });
      else if (drag.type === "player" || drag.type === "ball") {
        const size = Math.max(1, Math.min(40, drag.width + localX * 2));
        update(drag.id, { width: size, height: size });
      } else update(drag.id, { width: Math.max(1, Math.min(95, drag.width + localX * 2)), ...(!["line", "arrow"].includes(drag.type) ? { height: Math.max(1, Math.min(53, drag.height + localY * 2)) } : {}) });
    } else update(drag.id, { x: clampPitchPosition(drag.originX + dx), y: Math.max(2, Math.min(54.25, drag.originY + dy)) });
  };
  const stopDrag = () => { dragRef.current = null; };
  const pitch = <svg ref={svgRef} className={`${styles.pitch}${miniature ? " training-plan-pitch" : ""}`} viewBox="0 0 100 56.25" preserveAspectRatio="xMidYMid meet" onPointerMove={moveDrag} onPointerUp={stopDrag} onPointerLeave={stopDrag} onPointerDown={() => interactive && select(undefined)}>
      <defs>
        <pattern id="goal-net" width="1.6" height="1.6" patternUnits="userSpaceOnUse"><path d="M0 0L1.6 1.6M1.6 0L0 1.6" stroke="#d7e3d5" strokeWidth=".13" opacity=".9" /></pattern>
        <marker id="training-arrow-head" markerWidth="4" markerHeight="4" refX="3.3" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 Z" fill="context-stroke" /></marker>
      </defs>
      <rect width="100" height="56.25" fill={content.pitchColor} />
      <g fill="none" stroke={content.pitchLineColor} strokeWidth=".2" opacity=".86">
        <rect x="3.5" y="3.5" width="93" height="49.25" rx=".18" />
        <path d="M50 3.5v49.25M3.5 28.125h93" opacity=".18" />
        <circle cx="50" cy="28.125" r="7" /><circle cx="50" cy="28.125" r=".28" fill={content.pitchLineColor} />
        <rect x="3.5" y="15.1" width="11" height="26" /><rect x="85.5" y="15.1" width="11" height="26" />
        <rect x="3.5" y="21" width="4.3" height="14.2" /><rect x="92.2" y="21" width="4.3" height="14.2" />
        <path d="M14.5 23.8a7.5 7.5 0 0 1 0 8.7M85.5 23.8a7.5 7.5 0 0 0 0 8.7" />
      </g>
      {content.objects.map((stored) => {
        const object = { ...stored, y: Math.min(54.25, Math.max(2, stored.y)) };
        const selected = interactive && content.selectedObjectId === object.id;
        const handleX = object.x + Math.max(object.width / 2, object.type === "text" ? (object.label?.length ?? 4) * (object.fontSize ?? 3) * .3 : 1);
        const handleY = object.y + Math.max(object.height / 2, 1);
        return <g key={object.id}><TrainingObject object={object} selected={selected} onPointerDown={(event) => beginDrag(event, object)} />{selected && <g transform={`rotate(${object.rotation ?? 0} ${object.x} ${object.y})`}><line x1={object.x} y1={object.y - Math.max(object.height / 2, 1)} x2={object.x} y2={object.y - Math.max(object.height / 2, 1) - 3} stroke="#fff" strokeWidth=".25" pointerEvents="none" /><circle cx={object.x} cy={object.y - Math.max(object.height / 2, 1) - 3} r="1.1" fill="#fff" stroke="#253d22" strokeWidth=".25" style={{ cursor: "grab" }} onPointerDown={(event) => beginDrag(event, object, false, true)} /><rect x={handleX - .8} y={handleY - .8} width="1.6" height="1.6" fill="#fff" stroke="#253d22" strokeWidth=".2" style={{ cursor: "nwse-resize" }} onPointerDown={(event) => beginDrag(event, object, true)} /></g>}</g>;
      })}
    </svg>;
  if (miniature) return pitch;
  return <div className={styles.slide}>
    <header className={styles.sessionHeader}>
      <span><b>SEASON</b>{session?.season || "—"}</span><span><b>TEAM</b>{session?.team || "—"}</span><span><b>DATE</b>{session?.date || "—"}</span><span><b>MICROCYCLE</b>{session?.microcycle || "—"}</span><span><b>TRAINING UNIT</b>{session?.trainingUnit || "—"}</span>
    </header>
    <div className={styles.exerciseBody}><section className={styles.pitchPanel}><h1>{content.title || "EXERCISE"}</h1>{pitch}</section><aside className={styles.description}><h2>DESCRIPTION</h2>{interactive ? <textarea value={content.description ?? ""} placeholder="Add the exercise description…" onChange={(event) => onChange?.({ ...content, description: event.target.value })} /> : <p>{content.description || "No description."}</p>}</aside></div>
  </div>;
}

function TrainingObject({ object, selected, onPointerDown }: { object: TrainingExerciseObject; selected: boolean; onPointerDown: (event: React.PointerEvent<SVGGElement>) => void }) {
  const x = object.x;
  const y = object.y;
  const w = object.width;
  const h = object.height;
  const color = object.color ?? "#ffffff";
  const opacity = object.opacity ?? 1;
  const cls = `${styles.object}${selected ? ` ${styles.selected}` : ""}`;
  const strokeProps = { stroke: color, strokeWidth: object.strokeWidth ?? 1.3, strokeDasharray: object.dashed ? "2 1.5" : undefined, opacity, fill: "none" };
  const transform = `rotate(${object.rotation ?? 0} ${x} ${y})`;
  if (object.type === "player") {
    const showPhoto = Boolean(object.showPlayerPhoto && object.playerPhoto);
    const label = `${showPhoto && object.playerNumber ? `${object.playerNumber} ` : ""}${object.label || "PLAYER"}`;
    const labelY = y + w / 2 + 2.1;
    const labelWidth = Math.max(5.2, label.length * .98 + 1.25);
    return <g className={cls} transform={transform} onPointerDown={onPointerDown} opacity={opacity}>
      {object.showPlayerPhoto && object.playerPhoto ? <><defs><clipPath id={`player-photo-${object.id}`}><circle cx={x} cy={y} r={w / 2} /></clipPath></defs><image href={object.playerPhoto} x={x - w / 2} y={y - w / 2} width={w} height={w} preserveAspectRatio="xMidYMid slice" clipPath={`url(#player-photo-${object.id})`} /><circle cx={x} cy={y} r={w / 2} fill="none" stroke="#ffffff" strokeWidth=".3" /></> : <circle cx={x} cy={y} r={w / 2} fill={color} stroke="#ffffff" strokeWidth=".25" />}
      {!showPhoto && object.playerNumber && <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={w * .48} fontWeight="800" fill="#111111" pointerEvents="none">{object.playerNumber}</text>}
      {object.labelBackgroundEnabled ? <rect x={x - labelWidth / 2} y={labelY - 1.55} width={labelWidth} height={2.15} rx=".38" fill={object.labelBackgroundColor || "#111111"} /> : null}
      <text className={styles.name} x={x} y={labelY} textAnchor="middle" fontSize="1.65" fill={object.labelColor || "#ffffff"}>{label}</text>
    </g>;
  }
  if (object.type === "pole") return <g className={cls} transform={transform} onPointerDown={onPointerDown} opacity={opacity}><ellipse cx={x} cy={y + h / 2 - .4} rx={w / 2} ry={Math.max(.7, h * .11)} fill="#171717" /><path d={`M${x} ${y + h / 2 - .55}V${y - h / 2}`} stroke={color} strokeWidth={Math.max(.6, w * .32)} strokeLinecap="round" /><path d={`M${x + .32} ${y + h / 2 - .8}V${y - h / 2 + .35}`} stroke="#ff7666" strokeWidth=".16" /></g>;
  if (object.type === "cone") return <g className={cls} transform={transform} onPointerDown={onPointerDown} opacity={opacity}><ellipse cx={x} cy={y} rx={w / 2} ry={Math.max(.75, h / 2)} fill={color} /><ellipse cx={x} cy={y} rx={w * .21} ry={Math.max(.25, h * .2)} fill="#4c9633" stroke="#ff6a55" strokeWidth=".18" /><ellipse cx={x} cy={y + h * .08} rx={w * .43} ry={Math.max(.4, h * .34)} fill="none" stroke="#ff8273" strokeWidth=".16" /></g>;
  if (object.type === "goal") return <g className={cls} transform={transform} onPointerDown={onPointerDown} opacity={opacity}><rect x={x - w / 2} y={y - h / 2} width={w} height={h} fill="url(#goal-net)" stroke={color} strokeWidth=".35" /><path d={`M${x - w / 2} ${y - h / 2}h${w}M${x - w / 2} ${y + h / 2}h${w}`} stroke="#ffffff" strokeWidth=".35" /></g>;
  if (object.type === "ball") return <g className={cls} transform={transform} onPointerDown={onPointerDown} opacity={opacity}><image href={TRAINING_BALL_PNG} x={x - w / 2} y={y - w / 2} width={w} height={w} /></g>;
  if (object.type === "zone") return <g className={cls} transform={transform} onPointerDown={onPointerDown}><rect x={x - w / 2} y={y - h / 2} width={w} height={h} {...strokeProps} pointerEvents="all" /></g>;
  if (object.type === "text") return <g className={cls} transform={transform} onPointerDown={onPointerDown} opacity={opacity}><text className={styles.text} x={x} y={y} textAnchor="middle" fontSize={object.fontSize ?? 3} fontWeight={object.fontFamily === "heavy" ? 900 : object.fontFamily === "condensed" ? 700 : 500} fontFamily={object.fontFamily === "condensed" ? "Arial Narrow, Arial, sans-serif" : "Inter, Arial, sans-serif"} fill={color} style={object.shadow ? { filter: "drop-shadow(.18px .22px .14px rgba(0,0,0,.65))" } : undefined}>{object.label || "TEXT"}</text></g>;
  if (object.type === "zigzag-arrow") {
    return <g className={cls} transform={transform} onPointerDown={onPointerDown}><path d={curvedZigzagPath(x, y, w, h)} {...strokeProps} markerEnd="url(#training-arrow-head)" /></g>;
  }
  if (object.type === "line") return <g className={cls} transform={transform} onPointerDown={onPointerDown}><line x1={x - w / 2} y1={y} x2={x + w / 2} y2={y} {...strokeProps} /></g>;
  return <g className={cls} transform={transform} onPointerDown={onPointerDown}><line x1={x - w / 2} y1={y} x2={x + w / 2} y2={y} {...strokeProps} markerEnd="url(#training-arrow-head)" /></g>;
}

interface PlanProps { content: TrainingPlanSlideContent; interactive?: boolean; onChange?: (content: TrainingPlanSlideContent) => void; session?: TrainingSessionDetails | null; }

function descriptionFontSize(description: string) {
  if (description.length > 900) return 5.5;
  if (description.length > 650) return 6.5;
  if (description.length > 450) return 7.5;
  if (description.length > 280) return 9;
  if (description.length > 150) return 11;
  return 14;
}

export function TrainingPlanSlide({ content, interactive = false, onChange, session }: PlanProps) {
  const slides = useEditorStore((state) => state.slides);
  const planRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; startX: number; startY: number; x: number; y: number } | null>(null);
  const exercises = useMemo(() => content.exerciseSlideIds.map((id) => slides.find((slide) => slide.id === id)).filter((slide): slide is AnalysisSlide => slide?.content.kind === "training-exercise"), [content.exerciseSlideIds, slides]);
  const beginTextDrag = (event: React.PointerEvent<HTMLDivElement>, id: string, x: number, y: number) => {
    if (!interactive) return;
    event.stopPropagation();
    onChange?.({ ...content, selectedTextId: id });
    dragRef.current = { id, startX: event.clientX, startY: event.clientY, x, y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveText = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const rect = planRef.current?.getBoundingClientRect();
    if (!drag || !rect) return;
    onChange?.({ ...content, texts: content.texts.map((text) => text.id === drag.id ? { ...text, x: clampPitchPosition(drag.x + ((event.clientX - drag.startX) / rect.width) * 100), y: clampPitchPosition(drag.y + ((event.clientY - drag.startY) / rect.height) * 100) } : text) });
  };
  return <div ref={planRef} className={styles.plan} style={{ background: content.backgroundColor ?? "#ffffff" }} onPointerMove={moveText} onPointerUp={() => { dragRef.current = null; }} onPointerLeave={() => { dragRef.current = null; }}>
    <header className={styles.planHeader}><span><b>SEASON</b>{session?.season || "—"}</span><span><b>TEAM</b>{session?.team || "—"}</span><span><b>DATE</b>{session?.date || "—"}</span><span><b>MICROCYCLE</b>{session?.microcycle || "—"}</span><span><b>TRAINING UNIT</b>{session?.trainingUnit || "—"}</span></header>
    {exercises.length ? <div className={`${styles.planGrid} ${content.layout === "overview-grid" ? styles.overviewGrid : content.layout === "timeline" ? styles.timeline : styles.sessionGrid}`}>
      {exercises.map((exercise, index) => {
        const exerciseContent = exercise.content as TrainingExerciseSlideContent;
        const description = exerciseContent.description || "—";
        return <div className={styles.exerciseTile} key={exercise.id}><strong>{index + 1}. {exercise.name}</strong><div className={styles.planExercise}><TrainingExerciseSlide content={exerciseContent} miniature /><p style={{ fontSize: `${descriptionFontSize(description)}px` }}>{description}</p></div></div>;
      })}
    </div> : <div className={styles.emptyPlan}>Select exercise slides in the panel to build the training plan.</div>}
    {content.texts.map((text) => <div key={text.id} className={`${styles.planText}${content.selectedTextId === text.id ? ` ${styles.planTextSelected}` : ""}`} style={{ left: `${text.x}%`, top: `${text.y}%`, color: text.color, fontSize: `${text.fontSize}px`, fontWeight: text.fontFamily === "heavy" ? 900 : text.fontFamily === "condensed" ? 700 : 500, fontFamily: text.fontFamily === "condensed" ? "Arial Narrow, Arial, sans-serif" : "Inter, Arial, sans-serif", textShadow: text.shadow ? "1px 2px 2px rgba(0,0,0,.3)" : undefined }} onPointerDown={(event) => beginTextDrag(event, text.id, text.x, text.y)}>{text.text}</div>)}
  </div>;
}
