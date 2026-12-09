import assert from "node:assert/strict";
import test from "node:test";
import { clampPitchPosition, createTrainingExerciseObject, curvedZigzagPath } from "./training-exercise";
import { trainingExerciseToSvg } from "./training-exercise-svg";

test("training exercise objects use portable percentage coordinates", () => {
  const player = createTrainingExerciseObject("player");
  assert.equal(player.type, "player");
  assert.equal(player.x, 50);
  assert.equal(player.y, 50);
  assert.equal(player.labelBackgroundEnabled, false);
  assert.equal(player.labelColor, "#ffffff");
  assert.ok(player.id.length > 0);
});

test("training exercise text starts without a visual shadow", () => {
  const text = createTrainingExerciseObject("text");
  assert.equal(text.shadow, false);
});

test("training exercise positions stay inside the pitch", () => {
  assert.equal(clampPitchPosition(-10), 2);
  assert.equal(clampPitchPosition(120), 98);
  assert.equal(clampPitchPosition(43.5), 43.5);
});

test("Live Training diagrams preserve the editor's curved arrow, rotation and opacity", () => {
  const arrow = { ...createTrainingExerciseObject("zigzag-arrow"), rotation: 30, opacity: .6 };
  const svg = trainingExerciseToSvg({ kind: "training-exercise", title: "Exercise", description: "", pitchColor: "#2f922d", pitchLineColor: "#ffffff", objects: [arrow] });
  assert.ok(svg.includes(curvedZigzagPath(arrow.x, arrow.y, arrow.width, arrow.height)));
  assert.ok(svg.includes('transform="rotate(30 50 50)" opacity="0.6"'));
});
