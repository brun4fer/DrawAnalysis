import assert from "node:assert/strict";
import test from "node:test";
import { renameTrainingProjectSeason } from "./training-season-rename";

test("season renames preserve project exercises and session details", () => {
  const data = { slides: [{ id: "1", text: "keep" }], trainingSession: { season: "2025/26", team: "A", date: "2026-01-02", participantIds: ["p1"] } };
  const result = renameTrainingProjectSeason(data, new Map([["2025/26", "2026/27"]]));
  assert.deepEqual(result, { ...data, trainingSession: { ...data.trainingSession, season: "2026/27" } });
  assert.equal(data.trainingSession.season, "2025/26");
});
test("unrelated and malformed projects are not changed", () => {
  const renames = new Map([["2025/26", "2026/27"]]);
  assert.equal(renameTrainingProjectSeason({ trainingSession: { season: "other" } }, renames), null);
  assert.equal(renameTrainingProjectSeason(null, renames), null);
});
