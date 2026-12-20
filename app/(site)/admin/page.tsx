import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { mediaUrl } from "@/lib/media";
import { requireRole } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { moderate } from "./actions";
export default async function AdminQueue({ searchParams }: { searchParams: Promise<{ done?: string; err?: string }> }) {
  const { t } = await getI18n(); const sp = await searchParams; await requireRole("staff");
  const sb = (await createClient())!;
  const { data } = await sb.from("listings").select("id,title,description,price,currency,transaction_type,property_type,rooms,area_m2,address,contact_name,contact_phone,created_at,published_at,owner_id,profiles!listings_owner_id_fkey(full_name,email),listing_media(type,r2_key,sort_order)").eq("status", "pending").order("created_at", { ascending: true }).limit(100);
  type Row = NonNullable<typeof data>[number] & { profiles: { full_name: string | null; email: string | null } | null; listing_media: { type: string; r2_key: string; sort_order: number }[] };
  const rows = (data ?? []) as unknown as Row[];
  const inp = "w-full rounded-lg border border-line px-3 py-2 text-sm";
  return (<div>
    {sp.done && <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{t(sp.done === "approved" ? "adm.approved" : "adm.rejected")}</p>}
    {sp.err && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{t(sp.err === "reason" ? "adm.reasonNeeded" : "auth.err.generic")}</p>}
    <p className="mt-4 text-sm text-mute">{t("adm.pending", { n: rows.length })}</p>
    {rows.length === 0 ? <p className="mt-6 rounded-xl border border-line bg-soft p-8 text-center text-mute">{t("adm.empty")}</p> :
      <ul className="mt-4 space-y-5">{rows.map((l) => { const imgs = [...l.listing_media].filter((m) => m.type === "image").sort((a, b) => a.sort_order - b.sort_order);
        return (<li key={l.id} className="rounded-xl border border-line bg-white p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-lg font-bold text-navy">{l.title}</h2><span className="font-semibold text-ink">{Number(l.price).toLocaleString("en-US")} {l.currency}</span></div>
          <p className="mt-1 text-xs text-mute">{t(`tx.${l.transaction_type}`)} · {l.property_type}{l.rooms ? ` · ${l.rooms}` : ""}{l.area_m2 ? ` · ${l.area_m2} m²` : ""} · {new Date(l.created_at).toLocaleString("en-GB")}{l.published_at ? ` · ${t("adm.edited")}` : ""}</p>
          <p className="mt-1 text-xs text-mute">{t("adm.owner")}: {l.profiles?.full_name || "—"} · {l.profiles?.email || "—"} · {l.contact_phone}</p>
          <p className="mt-3 whitespace-pre-line text-sm text-ink">{l.description}</p>
          {imgs.length > 0 && <div className="mt-3 flex gap-2 overflow-x-auto">{imgs.map((m) => mediaUrl(m.r2_key) ? <img key={m.r2_key} src={mediaUrl(m.r2_key)} alt="" className="h-24 w-32 shrink-0 rounded-lg object-cover" /> : null)}</div>}
          <div className="mt-4 grid gap-3 sm:grid-cols-[auto_1fr_auto]">
            <form action={moderate}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="decision" value="approve" /><button className="w-full rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:brightness-95">{t("adm.approve")}</button></form>
            <form action={moderate} className="contents"><input type="hidden" name="id" value={l.id} /><input type="hidden" name="decision" value="reject" /><input name="reason" required minLength={3} maxLength={500} placeholder={t("adm.reasonPh")} className={inp} /><button className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-soft">{t("adm.reject")}</button></form>
          </div></li>); })}</ul>}
    <p className="mt-6 text-xs text-mute"><Link href="/" className="underline">{t("adm.back")}</Link></p></div>);
}
