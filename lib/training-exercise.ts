import type { TrainingExerciseObject, TrainingExerciseObjectType } from "@/types/slide";
import { createId } from "@/utils/id";

export const TRAINING_OBJECT_LABELS: Record<TrainingExerciseObjectType, string> = {
  player: "Player",
  arrow: "Arrow",
  "zigzag-arrow": "Zig-zag arrow",
  line: "Line",
  pole: "Training pole",
  cone: "Disc cone",
  goal: "Goal",
  ball: "Ball",
  text: "Text",
  zone: "Exercise zone",
};

const DEFAULTS: Record<TrainingExerciseObjectType, Omit<TrainingExerciseObject, "id" | "type">> = {
  player: { x: 50, y: 50, width: 3, height: 3, color: "#f7ed2f", label: "PLAYER", labelColor: "#ffffff", labelBackgroundEnabled: false, labelBackgroundColor: "#111111", opacity: 1 },
  arrow: { x: 50, y: 50, width: 16, height: 6, color: "#ffe32a", strokeWidth: .55, opacity: 1 },
  "zigzag-arrow": { x: 50, y: 50, width: 16, height: 5, color: "#111111", strokeWidth: .55, opacity: 1, dashed: true },
  line: { x: 50, y: 50, width: 16, height: 0, color: "#ffffff", strokeWidth: .55, opacity: 1, dashed: true },
  pole: { x: 50, y: 50, width: 1.8, height: 6, color: "#e93325", opacity: 1 },
  cone: { x: 50, y: 50, width: 3, height: 1.7, color: "#df241e", opacity: 1 },
  goal: { x: 50, y: 50, width: 3, height: 8, color: "#f6f7ef", opacity: 1 },
  ball: { x: 50, y: 50, width: 1.8, height: 1.8, color: "#ffffff", opacity: 1 },
  zone: { x: 50, y: 28.125, width: 22, height: 14, color: "#ffffff", strokeWidth: .45, dashed: true, opacity: 1 },
  text: { x: 50, y: 50, width: 0, height: 0, color: "#ffffff", label: "TEXT", fontSize: 2.4, fontFamily: "heavy", shadow: false, opacity: 1 },
};

export function curvedZigzagPath(x: number, y: number, width: number, height: number) {
  const start = x - width / 2;
  const step = width / 4;
  const amplitude = height / 2;
  return `M ${start} ${y} ${Array.from({ length: 4 }, (_, i) => `q ${step / 2} ${i % 2 ? -amplitude : amplitude} ${step} 0`).join(" ")}`;
}

export function createTrainingExerciseObject(type: TrainingExerciseObjectType, offset = 0): TrainingExerciseObject {
  const base = DEFAULTS[type];
  const nudged = offset % 6;
  return {
    id: createId(),
    type,
    ...base,
    x: Math.min(88, base.x + nudged * 4),
    y: Math.min(51, 28.125 + nudged * 3),
    label: type === "text" ? `TEXT ${offset + 1}` : base.label,
  };
}

export function clampPitchPosition(value: number) {
  return Math.max(2, Math.min(98, value));
}
