/** ePoint request signing (pure, server only: it needs the private key). Docs: developer.epoint.az/authentication
 *  data = base64(JSON), signature = base64(sha1_raw(private_key + data + private_key)). */
import { createHash, timingSafeEqual } from "node:crypto";
export const encodeData = (params: Record<string, unknown>): string => Buffer.from(JSON.stringify(params), "utf8").toString("base64");
export const sign = (data: string, privateKey: string): string => createHash("sha1").update(privateKey + data + privateKey, "utf8").digest("base64");
export const signParams = (params: Record<string, unknown>, privateKey: string) => { const data = encodeData(params); return { data, signature: sign(data, privateKey) }; };
/** Constant-time check of a callback signature. */
export function verifySignature(data: unknown, signature: unknown, privateKey: string): boolean {
  if (typeof data !== "string" || typeof signature !== "string" || !privateKey) return false;
  const a = Buffer.from(sign(data, privateKey)), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function decodeData<T = unknown>(data: string): T | null { try { return JSON.parse(Buffer.from(data, "base64").toString("utf8")) as T; } catch { return null; } }
