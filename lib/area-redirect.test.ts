import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "../proxy";

test("preserves supported areas across the login redirect", async () => {
  for (const area of ["individual-technique", "collective-tactics", "opponent-teams"]) {
    const response = await proxy(new NextRequest(`http://localhost:3000/?area=${area}`));
    const location = response.headers.get("location");
    assert.ok(location);
    assert.equal(new URL(location).searchParams.get("next"), `/?area=${area}`);
  }
});

test("does not carry an unknown area into the login redirect", async () => {
  const response = await proxy(new NextRequest("http://localhost:3000/?area=unknown"));
  const location = response.headers.get("location");
  assert.ok(location);
  assert.equal(new URL(location).searchParams.get("next"), "/");
});
