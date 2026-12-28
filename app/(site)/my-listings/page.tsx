import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccount, getMyListings, getSettings, type ListingStatus, type MyListing } from "@/lib/account";
import { getI18n } from "@/lib/i18n/server";
import { mediaUrl } from "@/lib/media";
import { supabaseConfigured } from "@/lib/supabase/env";
import { getUser } from "@/lib/supabase/server";
import ConfirmButton from "@/components/ConfirmButton";
import { listingAction } from "./actions";
export async function generateMetadata() { const { t } = await getI18n(); return { title: `${t("ml.title")} | VizooHome`, robots: { index: false } }; }
const TABS: ListingStatus[] = ["approved", "pending", "rejected", "paused"];
const TONE: Record<ListingStatus, string> = { approved: "bg-green-100 text-green-800", pending: "bg-amber/20 text-navy", rejected: "bg-red-100 text-red-700", paused: "bg-slate-200 text-slate-700" };
export default async function MyListingsPage({ searchParams }: { searchParams: Promise<{ tab?: string; created?: string; media?: string; err?: string }> }) {
  const { t, lang } = await getI18n(); const sp = await searchParams;
  if (!supabaseConfigured) return <div className="mx-auto max-w-md px-4 py-16"><p role="status" className="rounded-lg border border-line bg-soft p-4 text-sm text-mute">{t("auth.notConfigured")}</p></div>;
  const user = await getUser(); if (!user) redirect("/login?next=/my-listings");
  const [all, account, settings] = await Promise.all([getMyListings(user.id), getAccount(user.id, user.email ?? null), getSettings()]);
  const tab: ListingStatus = TABS.includes(sp.tab as ListingStatus) ? (sp.tab as ListingStatus) : sp.created ? "pending" : "approved";
  const rows = all.filter((l) => l.status === tab);
  const date = (d: string) => new Date(d).toLocaleDateString(lang === "az" ? "az-AZ" : lang === "ru" ? "ru-RU" : "en-GB");
  const btn = (op: string, l: MyListing, label: string, danger = false) => <form action={listingAction}><input type="hidden" name="op" value={op} /><input type="hidden" name="id" value={l.id} /><input type="hidden" name="tab" value={tab} />
    {danger ? <ConfirmButton message={t("ml.confirmDelete")} className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 transition hover:bg-soft">{label}</ConfirmButton>
      : <button className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink transition hover:bg-soft">{label}</button>}</form>;
  return (<div className="mx-auto max-w-4xl px-4 py-10 md:px-10 max-md:py-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold text-navy max-md:text-2xl">{t("ml.title")}</h1>
      <div className="flex items-center gap-3"><span className="text-sm text-mute">{t("cr.balance")}: <b className="text-navy">{account.balance}</b></span><Link href="/new-listing" className="rounded-lg bg-amber px-4 py-2.5 text-sm font-semibold text-navy">{t("nav.submit")}</Link></div></div>
    {sp.created && <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{t("ml.created")}{sp.media === "failed" ? ` ${t("ml.mediaFailed")}` : ""}</p>}
    {sp.err && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{t(sp.err === "credits" ? "f.err.credits" : sp.err === "admin" ? "ml.pausedByAdmin" : "auth.err.generic")}</p>}
    <div role="tablist" className="mt-6 flex flex-wrap gap-2 max-md:mt-4 max-md:gap-1.5">{TABS.map((s) => <Link key={s} role="tab" aria-selected={s === tab} href={`/my-listings?tab=${s}`} className={`rounded-full px-4 py-2 text-sm font-medium max-md:px-3 max-md:text-[13px] ${s === tab ? "bg-navy text-white" : "bg-soft text-ink hover:bg-line"}`}>{t(`ml.${s}`)} <span className="opacity-70">({all.filter((l) => l.status === s).length})</span></Link>)}</div>
    {rows.length === 0 ? <p className="mt-8 rounded-xl border border-line bg-soft p-8 text-center text-mute max-md:mt-4 max-md:p-5 max-md:text-sm">{t("ml.empty")}</p> :
      <ul className="mt-6 space-y-4 max-md:mt-4 max-md:space-y-3">{rows.map((l) => <li key={l.id} className="flex flex-col gap-4 rounded-xl border border-line bg-white p-4 sm:flex-row max-md:gap-3 max-md:p-3">
        <div className="h-28 w-full shrink-0 overflow-hidden rounded-lg bg-soft sm:w-40">{l.cover && mediaUrl(l.cover) ? <img src={mediaUrl(l.cover)} alt="" className="h-full w-full object-cover" /> : null}</div>
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[l.status]}`}>{t(`ml.${l.status}`)}</span><span className="text-xs text-mute">{t(`tx.${l.transaction_type}`)} · {date(l.created_at)}</span></div>
          <h2 className="mt-1 truncate text-lg font-bold text-navy max-md:text-base">{l.title}</h2><p className="text-sm font-semibold text-ink">{l.price.toLocaleString("en-US")} {l.currency}</p>
          {l.status === "pending" && <p className="mt-1 text-sm text-mute">{t("ml.pendingNote")}</p>}
          {l.status === "rejected" && l.rejection_reason && <p className="mt-1 text-sm text-red-700">{t("ml.reason")}: {l.rejection_reason}</p>}
          {l.status === "paused" && l.pause_reason && <p className="mt-1 text-sm text-mute">{t(`ml.pause.${l.pause_reason}`)}</p>}
          {l.status === "approved" && l.expires_at && <p className="mt-1 text-sm text-mute">{t("ml.expires", { d: date(l.expires_at) })}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {l.status === "approved" && <Link href={`/properties/${l.slug}`} className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink hover:bg-soft">{t("ml.view")}</Link>}
            {l.status === "approved" && btn("pause", l, t("ml.pauseBtn"))}
            {l.status === "paused" && l.pause_reason !== "admin" && btn("resume", l, t("ml.resume"))}
            {l.status === "rejected" && btn("resubmit", l, t("ml.resubmit"))}
            {btn("delete", l, t("ml.delete"), true)}
          </div></div></li>)}</ul>}
    <p className="mt-6 text-xs text-mute">{t("cr.cost", { n: settings.listing_cost, d: settings.listing_days })}</p>
  </div>);
}
