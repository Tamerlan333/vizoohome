import "server-only";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import type { EpointResult } from "@/lib/epoint/types";
import { notify } from "@/lib/telegram";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type HandlerOutcome = "ok" | "ignored" | "retry" | "reject";
/** Called once per VERIFIED ePoint callback. Maps it to the database function public.complete_payment (service role only):
 *  it is idempotent (an already-successful payment is returned as is), checks the amount, adds the credits and notifies the user. */
export async function onPaymentResult(r: EpointResult): Promise<HandlerOutcome> {
  if (!r.order_id || !UUID.test(r.order_id)) return "ignored";           // not one of our payments
  if (r.operation_code && r.operation_code !== "100") return "ignored";  // 001 = card registration
  if (r.status === "new" || r.status === "returned") return "ignored";   // not final / refund: handle refunds separately
  if (!adminConfigured()) { console.error("[epoint] SUPABASE_SERVICE_ROLE_KEY is not set: cannot complete payment", r.order_id); return "retry"; }
  const success = r.status === "success";
  const { error } = await createAdminClient().rpc("complete_payment", { p_payment: r.order_id, p_success: success, p_transaction: r.transaction ?? null, p_amount: r.amount ?? null, p_response: { status: r.status, code: r.code, message: r.message, bank_response: r.bank_response, rrn: r.rrn, card_mask: r.card_mask, trace_id: r.trace_id } });
  if (!error) {
    const sb = createAdminClient(), { data: pay } = await sb.from("payments").select("*").eq("id", r.order_id).maybeSingle(); // select(*): the owner column name is not visible from the app code
    const uid = pay?.user_id ?? pay?.owner_id, { data: prof } = uid ? await sb.from("profiles").select("full_name,email").eq("id", uid).maybeSingle() : { data: null };
    await notify({ emoji: success ? "💰" : "⚠️", title: success ? "Uğurlu ödəniş" : "Uğursuz ödəniş", fields: { Məbləğ: pay ? `${pay.amount_azn} AZN` : r.amount, Kredit: pay?.credits, İstifadəçi: [prof?.full_name, prof?.email].filter(Boolean).join(" · "), Status: r.status, Səbəb: success ? undefined : r.message, Sifariş: r.order_id } });
    return "ok";
  }
  console.error("[epoint] complete_payment failed", r.order_id, error.message);
  return /payment_not_found|amount_mismatch/.test(error.message) ? "reject" : "retry";
}
