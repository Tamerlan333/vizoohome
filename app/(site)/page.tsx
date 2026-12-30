import PropertySearch from "@/components/PropertySearch";
import PropertyCard from "@/components/PropertyCard";
import HeaderSnow from "@/components/christmas/HeaderSnow";
import SearchSnow from "@/components/christmas/SearchSnow";
import { CHRISTMAS_ENABLED } from "@/lib/christmas";
import { getI18n } from "@/lib/i18n/server";
import { listPublished } from "@/lib/listings";
export const metadata = { title: "VizooHome | Premium əmlak saytı" };
export default async function Home() {
  const { t } = await getI18n();
  const { rows } = await listPublished({});
  return (<>
    <section className="bg-navy px-4 py-10 text-white md:px-10 max-md:py-4"><div className="mx-auto max-w-site">
      <PropertySearch mapShortcut backdrop={CHRISTMAS_ENABLED && <SearchSnow />} /></div></section>
    <section className="mx-auto max-w-site px-4 pt-16 md:px-10 max-md:pt-7"><h2 className="text-3xl font-bold text-navy max-md:text-xl">{t("list.title")}</h2>
      {rows.length === 0 ? <p className="anim-up mt-8 rounded-xl border border-line bg-soft p-8 text-center text-mute max-md:mt-3 max-md:p-5 max-md:text-sm">{t("home.empty")}</p>
        : <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-md:mt-3 max-md:gap-4">{rows.slice(0, 6).map((p, i) => <PropertyCard key={p._id} p={p} index={i} />)}</div>}</section>
    {CHRISTMAS_ENABLED && <HeaderSnow />}</>);
}
