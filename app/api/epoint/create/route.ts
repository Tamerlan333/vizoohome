import { NextResponse } from "next/server";
import { epointConfig, epointConfigured } from "@/lib/epoint/config";
import { createPayment } from "@/lib/epoint/client";
import type { EpointLang } from "@/lib/epoint/types";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
const LANGS: EpointLang[] = ["az", "en", "ru"];
const json = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
/** Buy a credit package. Browser sends only { packageId }. We create the `payments` row (create_payment RPC, as the signed-in user),
 *  read the price FROM THE DATABASE, sign the ePoint request on the server and return the bank page URL. order_id = payments.id. */
export async function POST(req: Request) {
  if (!epointConfigured()) return json({ ok: false, error: "not_configured" }, 503);
  const sb = await createClient(); const { data: u } = (await sb?.auth.getUser()) ?? { data: { user: null } };
  if (!sb || !u.user) return json({ ok: false, error: "auth" }, 401);
  const b = (await req.json().catch(() => null)) as { packageId?: unknown; language?: unknown } | null;
  const packageId = typeof b?.packageId === "number" && Number.isInteger(b.packageId) ? b.packageId : null;
  if (packageId === null) return json({ ok: false, error: "invalid" }, 400);
  const language = LANGS.includes(b?.language as EpointLang) ? (b!.language as EpointLang) : "az";
  const { data: orderId, error } = await sb.rpc("create_payment", { p_package_id: packageId });
  if (error || typeof orderId !== "string") return json({ ok: false, error: /package_not_found/.test(error?.message ?? "") ? "invalid" : "failed" }, 400);
  const { data: pay } = await sb.from("payments").select("amount_azn,credits").eq("id", orderId).single();
  if (!pay) return json({ ok: false, error: "failed" }, 502);
  const site = epointConfig().siteUrl;
  try {
    const r = await createPayment({ amount: Number(pay.amount_azn), order_id: orderId, description: `VizooHome: ${pay.credits} credits`, language,
      success_redirect_url: `${site}/payment/success?order=${orderId}`, error_redirect_url: `${site}/payment/failed?order=${orderId}` });
    if (r.status !== "success" || !r.redirect_url) { console.warn("[epoint] create failed", r.message, r.trace_id); return json({ ok: false, error: "failed" }, 502); }
    return json({ ok: true, redirectUrl: r.redirect_url });
  } catch { return json({ ok: false, error: "network" }, 502); }
}
