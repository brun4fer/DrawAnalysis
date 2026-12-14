import assert from "node:assert/strict";
import test from "node:test";
import { clampPitchPosition, createTrainingExerciseObject, curvedZigzagPath } from "./training-exercise";
import { trainingExerciseToSvg } from "./training-exercise-svg";

test("training exercise objects use portable percentage coordinates", () => {
  const player = createTrainingExerciseObject("player");
  assert.equal(player.type, "player");
  assert.equal(player.x, 50);
  assert.equal(player.y, 28.125);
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
  assert.ok(svg.includes('transform="rotate(30 50 28.125)" opacity="0.6"'));
});


test("exercise zones and portable ball are preserved in imported diagrams", () => {
  const zone = createTrainingExerciseObject("zone");
  const ball = createTrainingExerciseObject("ball");
  const svg = trainingExerciseToSvg({ kind: "training-exercise", pitchColor: "#2f922d", pitchLineColor: "#ffffff", objects: [zone, ball] });
  assert.match(svg, /stroke-dasharray="2 1.5"/);
  assert.match(svg, /data:image\/png;base64,/);
});


test("training player numbers stay inside the circle or before the name when showing a photo", () => {
  const player = { ...createTrainingExerciseObject("player"), label: "Adriel", playerNumber: "20" };
  const content = { kind: "training-exercise" as const, pitchColor: "#2f922d", pitchLineColor: "#ffffff", objects: [player] };
  const normal = trainingExerciseToSvg(content);
  assert.match(normal, /dominant-baseline="central"[^>]*>20<\/text>/);
  assert.ok(normal.includes(">Adriel</text>"));
  const withPhoto = trainingExerciseToSvg({ ...content, objects: [{ ...player, showPlayerPhoto: true, playerPhoto: "data:image/png;base64,abc" }] });
  assert.ok(withPhoto.includes(">20 Adriel</text>"));
  assert.doesNotMatch(withPhoto, /dominant-baseline="central"/);
});
