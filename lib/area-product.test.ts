import assert from "node:assert/strict";
import test from "node:test";

test("GamePlan branding follows the portal area", async () => {
  process.env.NEXT_PUBLIC_APP_VARIANT = "gameplan";
  const { productForArea } = await import("./area-product");
  assert.equal(productForArea("collective-tactics").name, "Studies and Reports");
  assert.equal(productForArea("opponent-teams").name, "GamePlan");
});
