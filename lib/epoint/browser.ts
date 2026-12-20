"use client";
import type { StartPaymentInput, StartPaymentResult } from "./types";
/** Buy a credit package: `await startPayment({ packageId: 3 })`. On success the browser goes to the ePoint bank page and comes back
 *  to /payment/success or /payment/failed. */
export async function startPayment(input: StartPaymentInput): Promise<StartPaymentResult> {
  try {
    const res = await fetch("/api/epoint/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
    const j = (await res.json().catch(() => ({}))) as StartPaymentResult;
    if (res.ok && j.ok && j.redirectUrl) { window.location.assign(j.redirectUrl); return j; }
    return { ok: false, error: j.error ?? "failed" };
  } catch { return { ok: false, error: "network" }; }
}
