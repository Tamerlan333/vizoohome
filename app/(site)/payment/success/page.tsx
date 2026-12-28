import Link from "next/link";
import AutoRefresh from "@/components/AutoRefresh";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
export async function generateMetadata() { const { t } = await getI18n(); return { title: `${t("pay.success.title")} | VizooHome`, robots: { index: false } }; }
/** ePoint documents no parameters for this redirect, so it is NOT proof of payment. The real status is read from our own
 *  `payments` row (RLS: only the buyer sees it), which the verified callback updates through complete_payment. */
export default async function PaymentSuccessPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { t } = await getI18n(); const { order } = await searchParams;
  const ref = order && /^[0-9a-f-]{36}$/i.test(order) ? order : null;
  let status = "unknown" as "pending" | "success" | "failed" | "unknown";
  if (ref) { const sb = await createClient(); const { data } = (await sb?.from("payments").select("status,credits").eq("id", ref).maybeSingle()) ?? { data: null }; if (data) status = data.status as typeof status; }
  const paid = status === "success", wait = status === "pending";
  return (<div className="mx-auto max-w-md px-4 py-16 text-center max-md:py-8">
    {wait && <AutoRefresh />}
    <div aria-hidden="true" className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-soft text-3xl font-bold max-md:h-12 max-md:w-12 max-md:text-xl ${paid ? "text-green-600" : "text-amber"}`}>{paid ? "✓" : "…"}</div>
    <h1 className="mt-5 text-3xl font-bold text-navy max-md:mt-3 max-md:text-2xl">{paid ? t("pay.success.title") : t("pay.success.pendingTitle")}</h1>
    <p className="mt-2 text-mute">{paid ? t("pay.success.credited") : t("pay.success.text")}</p>
    <div className="mt-8 flex justify-center gap-3 max-md:mt-5 max-md:gap-2"><Link href="/new-listing" className="rounded-lg bg-amber px-5 py-3 font-semibold text-navy max-md:px-4 max-md:py-2.5 max-md:text-sm">{t("pay.toListing")}</Link><Link href="/profile" className="rounded-lg border border-line px-5 py-3 font-semibold text-ink max-md:px-4 max-md:py-2.5 max-md:text-sm">{t("nav.profile")}</Link></div>
  </div>);
}
