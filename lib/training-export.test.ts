import assert from "node:assert/strict";
import test from "node:test";
import { createTrainingPlanPages } from "./training-export";

test("training exports preserve selection order and split more than four exercises into pages", () => {
  const pages = createTrainingPlanPages(["a", "b", "c", "d", "e"], "session-grid");
  assert.equal(pages.length, 2);
  assert.equal(pages[0].content.kind, "training-plan");
  assert.equal(pages[1].content.kind, "training-plan");
  if (pages[0].content.kind !== "training-plan" || pages[1].content.kind !== "training-plan") return;
  assert.deepEqual(pages[0].content.exerciseSlideIds, ["a", "b", "c", "d"]);
  assert.deepEqual(pages[1].content.exerciseSlideIds, ["e"]);
  assert.equal(pages[1].content.layout, "session-grid");
});
