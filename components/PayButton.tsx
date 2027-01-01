"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { startPayment } from "@/lib/epoint/browser";
import { saveDraftNow } from "@/lib/listing-draft";
/** Buys one credit package through ePoint. <PayButton packageId={3} label="Al" /> */
export default function PayButton({ packageId, label, className }: { packageId: number; label: string; className?: string }) {
  const { t, lang } = useI18n(); const router = useRouter(); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function go() {
    setBusy(true); setErr("");
    await saveDraftNow(); // paying leaves the site: keep the half-written listing
    const r = await startPayment({ packageId, language: lang });
    if (r.ok) return;
    if (r.error === "auth") return router.push("/login?next=/new-listing");
    setBusy(false); setErr(t(r.error === "not_configured" ? "pay.err.notConfigured" : r.error === "network" ? "pay.err.network" : "pay.err.failed"));
  }
  return (<div><button type="button" onClick={go} disabled={busy} className={className ?? "w-full rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 active:scale-[.98] disabled:opacity-60"}>{busy ? t("pay.redirecting") : label}</button>
    {err && <p role="alert" className="mt-2 text-xs text-red-600">{err}</p>}</div>);
}
