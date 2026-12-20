import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNext } from "./safe-next.ts";
import { extOf, kindOf, maxBytes } from "./media.ts";
test("safeNext only allows same-site paths", () => {
  assert.equal(safeNext("/new-listing"), "/new-listing"); assert.equal(safeNext("/my-listings?tab=pending"), "/my-listings?tab=pending");
  for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", "javascript:alert(1)", "", undefined, 5]) assert.equal(safeNext(bad), "/profile");
});
test("media rules: allowed types, sizes and extensions", () => {
  assert.equal(kindOf("image/jpeg"), "image"); assert.equal(kindOf("video/mp4"), "video"); assert.equal(kindOf("image/svg+xml"), null); assert.equal(kindOf("application/pdf"), null);
  assert.equal(extOf("image/webp"), "webp"); assert.equal(extOf("text/html"), null);
  assert.ok(maxBytes("video") > maxBytes("image"));
});
