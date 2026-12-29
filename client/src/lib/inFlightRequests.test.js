import test from "node:test";
import assert from "node:assert/strict";
import { createInFlightRequests } from "./inFlightRequests.js";

test("shares concurrent reads but not completed requests", async () => {
  const share = createInFlightRequests();
  let calls = 0;
  const request = () => ++calls;
  const first = share("settings", request);
  assert.equal(first, share("settings", request));
  assert.equal(await first, 1);
  assert.equal(await share("settings", request), 2);
});

test("failed reads can be retried independently", async () => {
  const share = createInFlightRequests();
  await assert.rejects(share("a", () => { throw new Error("offline"); }));
  assert.equal(await share("a", () => "ok"), "ok");
});
