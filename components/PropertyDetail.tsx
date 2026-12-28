import Link from "next/link";
import { Phone } from "lucide-react";
import Gallery from "@/components/Gallery";
import PropertyCard from "@/components/PropertyCard";
import SaveButton from "@/components/SaveButton";
import StatusBadges from "@/components/StatusBadges";
import PropertyLocationMap from "@/components/PropertyLocationMap";
import { detailMarker } from "@/lib/map-markers";
import { formatPrice } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { labelOf } from "@/lib/locations";
import { descOf, locationOf, normalizeType, titleOf, type Property } from "@/lib/property-utils";
import { contactOf } from "@/lib/phone";
import { whatsappUrl } from "@/lib/whatsapp";
export default async function PropertyDetail({ p, related }: { p: Property; related: Property[] }) {
  const { t, lang } = await getI18n();
  const title = titleOf(p, lang), photos = p.photos ?? [], type = normalizeType(p.propertyType), land = type === "land";
  const rows: [string, string][] = [[t("d.type"), t(`ty.${type}`)], [t("d.tx"), t(`tx.${p.transaction}`)]];
  if (!land && p.rooms) rows.push([t("d.rooms"), String(p.rooms)]);
  if (p.areaM2) rows.push([t("d.area"), `${p.areaM2} ${t("u.m2")}`]);
  if (p.floor !== undefined && p.floor !== null) rows.push([t("d.floor"), p.totalFloors ? `${p.floor} / ${p.totalFloors}` : String(p.floor)]);
  if (!land && (p.buildingType === "new" || p.buildingType === "old")) rows.push([t("d.building"), t(`bt.${p.buildingType}`)]);
  if (p.address) rows.push([t("d.address"), p.address]);
  const loc = locationOf(p, lang); if (loc) rows.push([t("d.loc"), loc]);
  if (p.metroIds?.length) rows.push([t("d.metro"), p.metroIds.map((id) => labelOf(id, lang)).filter(Boolean).join(", ")]);
  const cta = <a href={whatsappUrl(t("wa.prop", { t: title }))} target="_blank" rel="noopener noreferrer" className="inline-block rounded-lg bg-amber px-5 py-3 font-semibold text-navy transition hover:brightness-95 active:scale-[.97] max-md:px-4 max-md:py-2.5 max-md:text-sm">{t("d.contact")}</a>;
  const desc = descOf(p, lang);
  const contact = contactOf(p.contactPhone, t("wa.prop", { t: title })); // null when missing/invalid -> block hidden
  const pin = detailMarker(p); // this listing's own stored coordinates, or null -> map section hidden
  return (<article className="mx-auto max-w-site px-4 py-8 md:px-10 max-md:py-4">
    <Link href="/properties" className="text-sm underline">{t("d.back")}</Link>
    <h1 className="mt-4 text-[clamp(1.6rem,3.5vw,2.4rem)] font-bold text-navy max-md:mt-2 max-md:text-xl max-md:leading-snug">{title}</h1>
    <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 max-md:mt-2 max-md:gap-x-3 max-md:gap-y-2"><p className="text-3xl font-bold text-navy max-md:w-full max-md:text-2xl">{formatPrice(p.price, p.currency, lang, p.transaction === "rent" ? t("price.month") : "")}</p>{cta}<SaveButton id={p._id} variant="full" /></div>
    <div className="mt-4 max-md:mt-3"><StatusBadges p={p} t={t} /></div>
    <h2 className="mt-8 text-xl font-semibold text-navy max-md:mt-6 max-md:text-lg">{t("d.gallery")}</h2><div className="mt-3"><Gallery photos={photos} title={title} /></div>
    <h2 className="mt-8 text-xl font-semibold text-navy max-md:mt-6 max-md:text-lg">{t("d.video")}</h2>
    {p.videoUrl ? <video controls preload="none" playsInline poster={photos[0] ? `${photos[0].url}?w=1200&auto=format` : undefined} src={p.videoUrl} className="mt-3 aspect-video w-full rounded-xl bg-navy" />
      : <div className="mt-3 flex aspect-video w-full items-center justify-center rounded-xl border border-line bg-soft text-sm text-mute">{t("d.novideo")}</div>}
    <div className="mt-8 grid gap-8 md:grid-cols-2 max-md:mt-6 max-md:gap-6"><div><h2 className="text-xl font-semibold text-navy max-md:text-lg">{t("d.about")}</h2>{desc && <p className="mt-3 whitespace-pre-line text-sm">{desc}</p>}
      <dl className="mt-4 space-y-1 text-sm">{rows.map(([a, b]) => <div key={a} className="flex justify-between gap-4 border-b border-line py-1"><dt className="text-mute">{a}</dt><dd className="text-right">{b}</dd></div>)}</dl></div>
      {contact && (<aside aria-labelledby="owner-contact" className="rounded-xl border border-line bg-soft p-5 md:self-start max-md:p-4">
        <h2 id="owner-contact" className="text-xl font-semibold text-navy max-md:text-lg">{t("contact.title")}</h2>
        <p className="mt-3 text-xs text-mute max-md:mt-2">{t("contact.phone")}</p>
        <a href={contact.tel} className="inline-flex items-center gap-2 break-all text-2xl font-bold text-navy transition-colors hover:text-amber max-md:text-xl"><Phone className="h-6 w-6 shrink-0 text-amber max-md:h-5 max-md:w-5" aria-hidden />{contact.display}</a>
        <div className="mt-4 flex flex-wrap gap-3 max-md:mt-3 max-md:gap-2">
          <a href={contact.tel} className="inline-flex min-h-[44px] items-center rounded-lg bg-navy px-5 text-sm font-semibold text-white transition active:scale-[.97]">{t("contact.call")}</a>
          <a href={contact.wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center rounded-lg bg-amber px-5 text-sm font-semibold text-navy transition hover:brightness-95 active:scale-[.97]">{t("contact.whatsapp")}</a></div></aside>)}</div>
    {pin && <section aria-labelledby="property-map" className="mt-8 max-md:mt-6"><h2 id="property-map" className="text-xl font-semibold text-navy max-md:text-lg">{t("d.map")}</h2>
      <PropertyLocationMap lat={pin.lat} lng={pin.lng} title={title} /></section>}
    <div className="mt-8 max-md:mt-6">{cta}</div>
    {related.length > 0 && <><h2 className="mt-12 text-2xl font-bold text-navy max-md:mt-8 max-md:text-xl">{t("d.related")}</h2><div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-md:gap-4">{related.map((r, i) => <PropertyCard key={r._id} p={r} index={i} />)}</div></>}</article>);
}
