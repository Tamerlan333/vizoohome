import { test } from "node:test";
import assert from "node:assert/strict";
import { DRAFT_TTL_MS, hasContent, isFresh, saveDraftNow, setDraftSaver } from "./listing-draft.ts";

const empty = { title: "", description: "", price: "", address: "", city: "" };
test("an untouched form is not saved, anything typed or picked is", () => {
  assert.equal(hasContent(empty, null, 0), false);
  assert.equal(hasContent({ ...empty, title: "  " }, null, 0), false);
  assert.equal(hasContent({ ...empty, title: "Ev" }, null, 0), true);
  assert.equal(hasContent(empty, { lat: 40.4, lng: 49.8 }, 0), true);
  assert.equal(hasContent(empty, null, 2), true);
});
test("a draft is offered for 24 hours only", () => {
  assert.equal(isFresh(1000, 1000), true);
  assert.equal(isFresh(1000, 1000 + DRAFT_TTL_MS - 1), true);
  assert.equal(isFresh(1000, 1000 + DRAFT_TTL_MS), false);
});
test("saving before payment calls the registered form, and a failure never blocks payment", async () => {
  let calls = 0;
  const off = setDraftSaver(async () => { calls++; });
  await saveDraftNow(); assert.equal(calls, 1);
  off(); await saveDraftNow(); assert.equal(calls, 1);
  setDraftSaver(async () => { throw new Error("quota"); })();
  const off2 = setDraftSaver(async () => { throw new Error("quota"); });
  await assert.doesNotReject(saveDraftNow()); off2();
});
