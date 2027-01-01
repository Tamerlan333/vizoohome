import { redirect } from "next/navigation";
import { CampaignColumn, CreditsColumn } from "@/components/CreditPackages";
import ListingForm from "@/components/ListingForm";
import { getAccount, getPackages, getSettings } from "@/lib/account";
import { getI18n } from "@/lib/i18n/server";
import { r2Configured } from "@/lib/r2";
import { getRefs } from "@/lib/refs";
import { supabaseConfigured } from "@/lib/supabase/env";
import { getRole } from "@/lib/staff";
import { getUser } from "@/lib/supabase/server";
export async function generateMetadata() { const { t } = await getI18n(); return { title: `${t("nl.title")} | VizooHome`, robots: { index: false } }; }
export default async function NewListingPage() {
  const { t } = await getI18n();
  if (!supabaseConfigured) return <div className="mx-auto max-w-md px-4 py-16"><p role="status" className="rounded-lg border border-line bg-soft p-4 text-sm text-mute">{t("auth.notConfigured")}</p></div>;
  const user = await getUser(); if (!user) redirect("/login?next=/new-listing");
  const [account, settings, packs, refs] = await Promise.all([getAccount(user.id, user.email ?? null), getSettings(), getPackages(), getRefs()]);
  const free = (await getRole(user.id)) === "admin"; // admins post for free (enforced again in the database)
  const campaign = packs.reduce<(typeof packs)[number] | undefined>((m, p) => (!m || p.price_azn < m.price_azn ? p : m), undefined);
  const regular = packs.filter((p) => p.id !== campaign?.id);
  return (<div className="mx-auto max-w-site px-4 py-10 md:px-10 max-md:py-6">
    <h1 className="text-3xl font-bold text-navy max-md:text-2xl">{t("nl.title")}</h1><p className="mt-2 text-sm text-mute max-md:mt-1">{t("nl.sub")}</p>
    {account.blocked && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{t("f.err.blocked")}</p>}
    <div className={`mt-8 grid gap-8 max-md:mt-4 max-md:gap-5 ${free ? "mx-auto max-w-3xl" : "lg:grid-cols-[260px_240px_minmax(0,1fr)]"}`}>
      {!free && <CreditsColumn packs={regular} balance={account.balance} cost={settings.listing_cost} days={settings.listing_days} />}
      {!free && <CampaignColumn pack={campaign} cost={settings.listing_cost} />}
      <section aria-label={t("nl.title")} className="rounded-2xl border border-line bg-white p-5 md:p-6 max-md:p-4">
        <ListingForm userId={user.id} refs={{ cities: refs.cities, districts: refs.districts, metro: refs.metro }} account={{ phone: account.phone, fullName: account.fullName, accountType: account.accountType, hasCompany: account.hasCompany }}
          cost={settings.listing_cost} days={settings.listing_days} balance={account.balance} maxImages={settings.max_images} maxVideos={settings.max_videos} mediaEnabled={r2Configured()} free={free} />
      </section>
    </div></div>);
}
