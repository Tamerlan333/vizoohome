import { getI18n } from "@/lib/i18n/server";
import { requireRole } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { setUser } from "../actions";
export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; ok?: string; err?: string }> }) {
  const { t } = await getI18n(); const sp = await searchParams; const { user: me } = await requireRole("admin", "/admin/users");
  const q = (sp.q ?? "").trim().slice(0, 100).replace(/[%,()*\\]/g, ""); const sb = (await createClient())!;
  let query = sb.from("profiles").select("id,email,full_name,phone,role,is_blocked,created_at,wallets(balance)").order("created_at", { ascending: false }).limit(100);
  if (q) query = query.or(`email.ilike.%${q}%,full_name.ilike.%${q}%,phone.ilike.%${q}%`);
  const { data } = await query;
  type Row = { id: string; email: string | null; full_name: string | null; phone: string | null; role: string; is_blocked: boolean; wallets: { balance: number } | { balance: number }[] | null };
  const rows = (data ?? []) as unknown as Row[]; const bal = (r: Row) => (Array.isArray(r.wallets) ? r.wallets[0]?.balance : r.wallets?.balance) ?? 0;
  const inp = "rounded-lg border border-line px-2 py-1.5 text-sm", btn = "rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink hover:bg-soft";
  return (<div>
    {sp.ok && <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{t("adm.saved")}</p>}
    {sp.err && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{t(sp.err === "self" ? "adm.errSelf" : sp.err === "amount" ? "adm.errAmount" : sp.err === "balance" ? "adm.errBalance" : "auth.err.generic")}</p>}
    <form className="mt-4 flex gap-2"><input name="q" defaultValue={sp.q ?? ""} placeholder={t("adm.search")} className={`${inp} w-full max-w-sm`} /><button className={btn}>{t("adm.searchBtn")}</button></form>
    <p className="mt-3 text-xs text-mute">{t("adm.usersNote")}</p>
    <ul className="mt-4 space-y-3">{rows.map((r) => { const self = r.id === me.id; const hid = <><input type="hidden" name="id" value={r.id} /><input type="hidden" name="q" value={q} /></>;
      return (<li key={r.id} className="rounded-xl border border-line bg-white p-4">
        <div className="flex flex-wrap items-center gap-2"><b className="text-navy">{r.full_name || "—"}</b><span className="text-sm text-mute">{r.email ?? "—"} · {r.phone ?? "—"}</span>
          <span className="rounded-full bg-soft px-2.5 py-0.5 text-xs font-semibold">{r.role}</span>{r.is_blocked && <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">{t("adm.blocked")}</span>}
          <span className="ml-auto text-sm text-mute">{t("cr.balance")}: <b className="text-navy">{bal(r)}</b></span></div>
        {self ? <p className="mt-2 text-xs text-mute">{t("adm.you")}</p> : <div className="mt-3 flex flex-wrap items-center gap-3">
          <form action={setUser} className="flex gap-2">{hid}<input type="hidden" name="op" value="role" /><select name="role" defaultValue={r.role} className={inp}><option value="user">user</option><option value="moderator">moderator</option><option value="admin">admin</option></select><button className={btn}>{t("adm.setRole")}</button></form>
          <form action={setUser}>{hid}<input type="hidden" name="op" value={r.is_blocked ? "unblock" : "block"} /><button className={`${btn} ${r.is_blocked ? "" : "text-red-700"}`}>{r.is_blocked ? t("adm.unblock") : t("adm.block")}</button></form>
          <form action={setUser} className="flex gap-2">{hid}<input type="hidden" name="op" value="credits" /><input name="amount" type="number" step="1" placeholder="±" required className={`${inp} w-20`} /><input name="note" maxLength={200} placeholder={t("adm.note")} className={`${inp} w-32`} /><button className={btn}>{t("adm.credits")}</button></form></div>}
      </li>); })}</ul>
    {rows.length === 0 && <p className="mt-6 rounded-xl border border-line bg-soft p-8 text-center text-mute">{t("adm.noUsers")}</p>}</div>);
}
