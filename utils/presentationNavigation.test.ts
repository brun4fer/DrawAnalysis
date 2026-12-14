import assert from "node:assert/strict";
import test from "node:test";
import { seekPreviewVideo } from "./presentationNavigation";

test("preview arrows seek five seconds without leaving the current clip", () => {
  const clip = { startTime: 10, endTime: 30 };
  assert.equal(seekPreviewVideo(clip, 3, 20, 5), 8);
  assert.equal(seekPreviewVideo(clip, 3, 20, -5), 0);
  assert.equal(seekPreviewVideo(clip, 18, 20, 5), 19.999);
});

test("preview seeking keeps inserted freezes aligned with the source video", () => {
  const clip = { startTime: 10, endTime: 30, freezeFrames: [{ id: "f1", sourceTime: 15, duration: 3 }] };
  assert.equal(seekPreviewVideo(clip, 2, 23, 5), 10);
  assert.equal(seekPreviewVideo(clip, 10, 23, -5), 2);
});
