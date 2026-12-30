"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Boxes, Building2, Home, LayoutGrid, Map as MapIcon, Mountain, Sparkles, Landmark, Store } from "lucide-react";
import LocationPicker from "./LocationPicker";
import AdvancedFilters from "./AdvancedFilters";
import { countActive, emptyAdvancedForm, formFromFilters, serializeAdvanced, validateAdvanced, type AdvancedFilters as AdvFilters } from "@/lib/advanced-filters";
import { emptySelection, normalize, serializeSelection, type Selection } from "@/lib/location-selection";
import { useI18n } from "@/lib/i18n/client";
import { polygonToParam, type GeoPolygon } from "@/lib/geo";
const TYPES = [["", "search.allTypes", LayoutGrid], ["apartment", "ty.apartment", Building2], ["yard-house", "ty.yard-house", Home], ["land", "ty.land", Mountain], ["commercial", "ty.commercial", Store], ["other", "ty.other", Boxes]] as const;
const BUILDINGS = [["new", "bt.new", Sparkles], ["old", "bt.old", Landmark]] as const;
const inp = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink max-md:h-10 max-md:py-1.5 max-md:text-base";
const tile = (on: boolean) => `flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition duration-150 max-md:min-h-9 max-md:gap-1.5 max-md:px-2.5 max-md:py-1 max-md:text-[13px] ${on ? "scale-[1.02] border-amber bg-amber/10 font-semibold text-navy" : "border-line bg-white hover:bg-soft"}`;
const sticker = (on: boolean) => `grid h-6 w-6 place-items-center rounded-md transition-colors duration-150 max-md:h-5 max-md:w-5 ${on ? "bg-amber/25 text-navy" : "bg-navy/10 text-navy"}`;
/** Same name as in PropertyMap.tsx (kept separate so the home page does not load the map code; a test checks they match). */
const AREA_SYNC_EVENT = "vh:area-sync";
/**
 * Tells the map (if one is on the page) that this form is about to navigate, BEFORE navigating: the map cancels its
 * pending delayed URL write, so neither Reset nor a filter submit can be overridden by it, however slow the response.
 * Returns the map's latest area for "submit" ("" = none), or undefined when no ready map answered.
 */
function syncMapArea(reason: "reset" | "submit"): string | undefined {
  const detail: { reason: "reset" | "submit"; poly?: string } = { reason };
  window.dispatchEvent(new CustomEvent(AREA_SYNC_EVENT, { detail })); // listeners run synchronously
  return detail.poly;
}
export interface Initial extends Partial<AdvFilters> { transaction?: string; city?: string; districts?: string[]; settlements?: string[]; metro?: string[]; type?: string; building?: string; rooms?: number; minPrice?: number; maxPrice?: number; polygon?: GeoPolygon }
/** mapShortcut (home page only): map button next to the location field; opens the results page with the draw tool armed.
 *  backdrop (home page only): decoration painted over the card's background but under all of its content. */
export default function PropertySearch({ initial = {}, mapShortcut = false, backdrop }: { initial?: Initial; mapShortcut?: boolean; backdrop?: React.ReactNode }) {
  const { t } = useI18n(); const r = useRouter();
  const [tx, setTx] = useState(initial.transaction === "rent" ? "rent" : "sale");
  const [sel, setSel] = useState<Selection>(() => normalize({ city: initial.city, districts: initial.districts, settlements: initial.settlements, metro: initial.metro }));
  const [type, setType] = useState(initial.type ?? ""); const [building, setBuilding] = useState(initial.building ?? ""); const [rooms, setRooms] = useState(initial.rooms ? String(initial.rooms) : "");
  const [mn, setMn] = useState(initial.minPrice?.toString() ?? ""); const [mx, setMx] = useState(initial.maxPrice?.toString() ?? ""); const [err, setErr] = useState("");
  const [adv, setAdv] = useState(() => formFromFilters(initial)); const land = type === "land";
  const [advOpen, setAdvOpen] = useState(() => countActive(formFromFilters(initial), { land: initial.type === "land" }) > 0 || (initial.type !== "land" && !!(initial.building || initial.rooms)));
  function submit(e?: React.FormEvent, draw = false) {
    e?.preventDefault();
    if ((mn && +mn < 0) || (mx && +mx < 0)) return setErr(t("err.neg"));
    if (mn && mx && +mx < +mn) return setErr(t("err.range"));
    const ae = validateAdvanced(adv, { land }); if (ae.area || ae.floor) { setAdvOpen(true); return; }
    setErr(""); const q = new URLSearchParams({ transaction: tx });
    Object.entries({ ...serializeSelection(sel), type, building: land ? "" : building, rooms: land ? "" : rooms, minPrice: mn, maxPrice: mx, ...serializeAdvanced(adv, { land }) }).forEach(([k, v]) => v && q.set(k, v));
    // Keep the area drawn on the map: the map answers with its latest area (even one whose URL write is still pending)
    // and drops that pending write, so this navigation alone decides the URL. No map (home page) or a map that is not
    // ready: the server's area is kept as before.
    const poly = syncMapArea("submit") ?? (initial.polygon ? polygonToParam(initial.polygon) : "");
    if (poly) q.set("poly", poly);
    if (draw) q.set("draw", "1"); // the results page arms the existing "Ərazini seç" tool (PropertyMap autoDraw)
    r.push(`/properties?${q}`);
  }
  function reset() { setTx("sale"); setSel(emptySelection()); setType(""); setBuilding(""); setRooms(""); setMn(""); setMx(""); setErr(""); setAdv(emptyAdvancedForm()); setAdvOpen(false); syncMapArea("reset"); r.push("/properties"); }
  return (<form onSubmit={submit} className={`rounded-xl bg-white p-4 text-ink shadow-sm max-md:p-3 ${backdrop ? "relative [&>:not(canvas)]:relative" : ""}`} aria-label={t("search.aria")}>{backdrop}
    <div role="tablist" className="mb-4 flex gap-2 max-md:mb-3">{(["sale", "rent"] as const).map((v) => <button key={v} type="button" role="tab" aria-selected={tx === v} onClick={() => setTx(v)} className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${tx === v ? "bg-navy text-white" : "bg-soft"}`}>{t(`tab.${v}`)}</button>)}</div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><div className="flex items-start gap-3 sm:col-span-2 max-md:min-w-0 max-md:gap-2"><div className="min-w-0 flex-1"><LocationPicker value={sel} onChange={setSel} /></div>
      {mapShortcut && <button type="button" onClick={() => submit(undefined, true)} aria-label={t("search.mapArea")} title={t("search.mapArea")} className="mt-[18px] grid h-12 w-12 max-md:mt-5 max-md:h-10 max-md:w-10 shrink-0 place-items-center rounded-full bg-amber/10 text-navy transition duration-150 hover:bg-amber/20 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber"><MapIcon className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden /></button>}</div></div>
    <fieldset className="mt-4 max-md:mt-3"><legend className="text-xs font-medium text-mute">{t("search.type")}</legend>
      <div role="radiogroup" className="mt-1 flex flex-wrap gap-2 max-md:gap-1.5">{TYPES.map(([v, k, Icon]) => <button key={v} type="button" role="radio" aria-checked={type === v} onClick={() => setType(v)} className={tile(type === v)}><span className={sticker(type === v)}><Icon className="h-3.5 w-3.5" aria-hidden /></span>{t(k)}</button>)}</div></fieldset>
    <div className="mt-4 grid gap-3 sm:grid-cols-3 max-md:mt-3 max-md:gap-2.5 max-sm:grid-cols-2">
      <label className="text-xs font-medium text-mute">{t("search.min")}<input type="number" min={0} value={mn} onChange={(e) => setMn(e.target.value)} className={inp} /></label>
      <label className="text-xs font-medium text-mute">{t("search.max")}<input type="number" min={0} value={mx} onChange={(e) => setMx(e.target.value)} className={inp} /></label>
      <div className="flex items-end gap-2 max-sm:col-span-2"><button className="flex-1 rounded-lg bg-amber px-4 py-2.5 font-semibold text-navy transition hover:brightness-95 active:scale-[.97] max-md:h-10 max-md:py-0 max-md:text-sm">{t("search.go")}</button>
        <button type="button" onClick={reset} className="rounded-lg border border-line px-3 py-2.5 text-sm transition active:scale-95 max-md:h-10 max-md:py-0">{t("search.reset")}</button></div></div>
    <AdvancedFilters value={adv} onChange={setAdv} open={advOpen} onToggle={() => setAdvOpen((o) => !o)} land={land} extraActive={land ? 0 : (building ? 1 : 0) + (rooms ? 1 : 0)} onApply={() => submit()} onReset={() => { setAdv(emptyAdvancedForm()); setBuilding(""); setRooms(""); }}>
      {!land && <fieldset className="anim-up min-w-0 sm:col-span-2 lg:col-span-1"><legend className="text-xs font-medium text-mute">{t("search.building")}</legend>
        <div role="radiogroup" className="mt-1 flex flex-wrap gap-2 max-md:gap-1.5">{BUILDINGS.map(([v, k, Icon]) => <button key={v} type="button" role="radio" aria-checked={building === v} onClick={() => setBuilding(building === v ? "" : v)} className={tile(building === v)}><span className={sticker(building === v)}><Icon className="h-3.5 w-3.5" aria-hidden /></span>{t(k)}</button>)}</div></fieldset>}
      {!land && <div className="anim-up min-w-0 sm:col-span-2"><p id="rl" className="text-xs font-medium text-mute">{t("search.rooms")}</p>
        <div role="radiogroup" aria-labelledby="rl" className="mt-1 grid grid-cols-3 gap-2 sm:grid-cols-6 max-md:gap-1.5">{["", "1", "2", "3", "4", "5"].map((v) => <button key={v} type="button" role="radio" aria-checked={rooms === v} onClick={() => setRooms(v)} className={`rounded-lg border px-2 py-2 text-sm transition duration-150 max-md:min-h-9 max-md:py-1 max-md:text-[13px] ${rooms === v ? "scale-[1.02] border-amber bg-amber/10 font-semibold" : "border-line bg-white hover:bg-soft"}`}>{v ? (v === "5" ? t("rooms.5") : t("rooms.n", { n: v })) : t("rooms.any")}</button>)}</div></div>}
    </AdvancedFilters>
    <p role="alert" className="mt-2 min-h-5 text-sm text-[#B91C1C] max-md:mt-1 max-md:min-h-0 max-md:empty:mt-0">{err}</p></form>);
}
