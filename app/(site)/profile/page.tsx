import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import { getUser } from "@/lib/supabase/server";
import { getAccount } from "@/lib/account";
import { signOut, updateName } from "./actions";
export async function generateMetadata() { const { t } = await getI18n(); return { title: `${t("profile.title")} | VizooHome`, robots: { index: false } }; }
export default async function ProfilePage() {
  const { t } = await getI18n();
  if (!supabaseConfigured) return <div className="mx-auto max-w-md px-4 py-16"><p role="status" className="rounded-lg border border-line bg-soft p-4 text-sm text-mute">{t("auth.notConfigured")}</p></div>;
  const user = await getUser(); if (!user) redirect("/login");
  const account = await getAccount(user.id, user.email ?? null);
  const name = (user.user_metadata?.full_name as string | undefined) ?? "";
  const provider = (user.app_metadata?.provider as string | undefined) ?? "email";
  const row = (k: string, v?: string | null) => v ? <div className="flex justify-between gap-4 border-b border-line py-3 text-sm max-md:py-2.5"><dt className="text-mute">{k}</dt><dd className="break-all text-right font-medium text-ink">{v}</dd></div> : null;
  return (<div className="mx-auto max-w-md px-4 py-10 md:py-16 max-md:py-6">
    <h1 className="text-3xl font-bold text-navy max-md:text-2xl">{t("profile.title")}</h1>
    <dl className="mt-6 max-md:mt-3">{row(t("auth.name"), name)}{row(t("auth.email"), user.email)}{row(t("auth.phone"), user.phone ? `+${user.phone.replace(/^\+/, "")}` : null)}{row(t("profile.signedInWith"), provider)}{row(t("profile.balance"), String(account.balance))}</dl>
    <div className="mt-4 flex flex-wrap gap-2"><Link href="/new-listing" className="rounded-lg bg-amber px-4 py-2.5 text-sm font-semibold text-navy">{t("nav.submit")}</Link><Link href="/my-listings" className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:bg-soft">{t("ml.title")}</Link></div>
    <form action={updateName} className="mt-6 space-y-3">
      <label className="block text-sm font-medium text-ink">{t("auth.name")}<input name="name" defaultValue={name} maxLength={80} className="mt-1 w-full rounded-lg border border-line px-3 py-2.5 outline-none focus:border-navy focus:ring-2 focus:ring-amber/40 max-md:h-10 max-md:py-1.5 max-md:text-base" /></label>
      <button className="rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">{t("profile.save")}</button>
    </form>
    <div className="mt-8 max-md:mt-6 flex items-center justify-between"><Link href="/saved" className="text-sm font-medium text-navy underline">{t("nav.saved")}</Link>
      <form action={signOut}><button className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-soft">{t("auth.logout")}</button></form></div>
  </div>);
}
