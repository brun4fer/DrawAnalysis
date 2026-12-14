import assert from "node:assert/strict";
import test from "node:test";
import { reconcileTrainingSeasons } from "./training-season-sync";

const base = { current: ["27/28"], requested: ["27/28", "28/29"], archived: ["28/29", "30/31"], aliases: {}, renames: [], restore: [] };
test("explicitly restored season is synchronized without restoring unrelated seasons", () => {
  const result = reconcileTrainingSeasons({ ...base, restore: ["28/29"] });
  assert.deepEqual(result.seasons, ["27/28", "28/29"]);
  assert.deepEqual(result.archivedSeasons, ["30/31"]);
});
test("stale data cannot silently restore a removed season", () => {
  assert.throws(() => reconcileTrainingSeasons(base), /explicit restoration/);
  assert.throws(() => reconcileTrainingSeasons({ ...base, restore: ["30/31"] }), /Invalid season restoration/);
});
test("season aliases cannot silently restore an archived season", () => {
  assert.throws(() => reconcileTrainingSeasons({ ...base, requested: ["old"], aliases: { old: "28/29" } }), /explicit restoration/);
});
