import assert from "node:assert/strict";
import test from "node:test";
import { slidePickerOrder } from "./slide-picker-order";

test("training video variants expose the requested slides in row order", () => {
  assert.deepEqual(slidePickerOrder("individual-training-video-analysis"), ["player-profile", "title", "written-report", "tactical-board", "video", "image", "text"]);
  assert.deepEqual(slidePickerOrder("collective-training-video-analysis"), ["team-overview", "title", "written-report", "tactical-board", "video", "image", "text"]);
});

test("other products keep their existing ordering", () => {
  assert.deepEqual(slidePickerOrder("tactidraw"), ["kickoff", "team-overview", "lineup", "title", "written-report", "tactical-board", "video", "image", "text"]);
  assert.equal(slidePickerOrder("gameplan"), null);
});
