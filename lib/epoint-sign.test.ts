import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { decodeData, encodeData, sign, verifySignature } from "./epoint/sign.ts";
test("signature = base64(sha1_raw(private+data+private))", () => {
  const data = encodeData({ public_key: "i000000001", amount: 20.5 });
  assert.equal(sign(data, "secret"), createHash("sha1").update("secret" + data + "secret").digest().toString("base64"));
  assert.deepEqual(decodeData(data), { public_key: "i000000001", amount: 20.5 });
});
test("verifySignature accepts the genuine one and rejects tampering", () => {
  const data = encodeData({ order_id: "a", status: "success" }); const s = sign(data, "k");
  assert.ok(verifySignature(data, s, "k"));
  assert.ok(!verifySignature(data, s, "other")); assert.ok(!verifySignature(data + "x", s, "k"));
  assert.ok(!verifySignature(undefined, s, "k")); assert.ok(!verifySignature(data, s, ""));
});
