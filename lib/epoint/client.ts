import "server-only";
import { epointConfig } from "./config";
import { decodeData, signParams } from "./sign";
import type { CreatePaymentParams, CreatePaymentResponse, EpointResult } from "./types";
async function call<T>(path: string, params: Record<string, unknown>): Promise<T> {
  const c = epointConfig(); const { data, signature } = signParams({ public_key: c.publicKey, ...params }, c.privateKey);
  const res = await fetch(`${c.apiUrl}/${path}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ data, signature }), cache: "no-store", signal: AbortSignal.timeout(15000) });
  return (await res.json()) as T;
}
/** POST /request -> redirect_url of the bank page. */
export const createPayment = (p: CreatePaymentParams) => call<CreatePaymentResponse>("request", { currency: "AZN", ...p });
/** POST /get-status: ask ePoint for the truth (use this, not the browser redirect, to decide if an order is paid). */
export const getStatus = (transaction: string) => call<EpointResult>("get-status", { transaction });
export { decodeData };
