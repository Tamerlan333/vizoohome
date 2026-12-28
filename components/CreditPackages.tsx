import PayButton from "@/components/PayButton";
import { getI18n } from "@/lib/i18n/server";
import type { Pack } from "@/lib/account";
/** Left column: current balance + the regular credit packages. 1 AZN = 1 credit (credits equal the price in the database). */
export async function CreditsColumn({ packs, balance, cost, days }: { packs: Pack[]; balance: number; cost: number; days: number }) {
  const { t } = await getI18n();
  return (<aside id="credits" className="space-y-4 lg:sticky lg:top-24 lg:self-start max-md:space-y-3">
    <div className="rounded-2xl bg-navy p-5 text-white max-md:p-4"><p className="text-sm text-white/70">{t("cr.balance")}</p><p className="mt-1 text-4xl font-bold max-md:text-3xl">{balance}<span className="ml-2 text-base font-medium text-white/70">{t("cr.unit")}</span></p>
      <p className="mt-3 text-xs text-white/70">{t("cr.cost", { n: cost, d: days })}</p></div>
    <h2 className="text-lg font-bold text-navy max-md:text-base">{t("cr.title")}</h2>
    {packs.length === 0 ? <p className="text-sm text-mute">{t("cr.none")}</p> : <ul className="space-y-3 max-md:space-y-2">{packs.map((p) => <li key={p.id} className="rounded-xl border border-line bg-white p-4 max-md:p-3">
      <div className="flex items-baseline justify-between"><span className="text-xl font-bold text-navy max-md:text-lg">{p.price_azn} AZN</span><span className="text-sm text-mute">{t("cr.credits", { n: p.credits })}</span></div>
      <div className="mt-3 max-md:mt-2"><PayButton packageId={p.id} label={t("cr.buy")} /></div></li>)}</ul>}
    <p className="text-xs text-mute">{t("cr.rate")}</p>
  </aside>);
}
/** Middle column: the campaign (the cheapest "starter" package). */
export async function CampaignColumn({ pack, cost }: { pack: Pack | undefined; cost: number }) {
  const { t } = await getI18n();
  return (<aside className="lg:sticky lg:top-24 lg:self-start">
    <div className="rounded-2xl border-2 border-amber bg-amber/10 p-5 max-md:p-4">
      <span className="inline-block rounded-full bg-amber px-3 py-1 text-xs font-bold uppercase tracking-wide text-navy">{t("cr.campaign")}</span>
      {pack ? <><p className="mt-3 text-4xl font-bold text-navy max-md:mt-2 max-md:text-3xl">{pack.price_azn} AZN</p><p className="mt-1 text-sm text-ink">{t("cr.campaignText", { n: pack.credits })}</p>
        {pack.credits < cost && <p className="mt-2 text-xs text-mute">{t("cr.campaignNote", { c: cost })}</p>}
        <div className="mt-4"><PayButton packageId={pack.id} label={t("cr.buy")} className="w-full rounded-lg bg-amber px-4 py-2.5 text-sm font-semibold text-navy transition hover:brightness-95 active:scale-[.98] disabled:opacity-60" /></div></>
        : <p className="mt-3 text-sm text-mute">{t("cr.none")}</p>}
    </div></aside>);
}
