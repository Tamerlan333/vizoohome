"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import LocationPinPicker, { pinMapConfig } from "@/components/LocationPinPicker";
import { useI18n } from "@/lib/i18n/client";
import { deleteDraft, hasContent, readDraft, setDraftSaver, writeDraft } from "@/lib/listing-draft";
import { ACCEPT, extOf, kindOf, maxBytes } from "@/lib/media";
import { normalizePhone } from "@/lib/phone";
import type { Names } from "@/lib/refs";
import { createClient } from "@/lib/supabase/client";

export interface FormRefs { cities: { id: number; slug: string; name: Names }[]; districts: { id: number; city_id: number; name: Names }[]; metro: { id: number; city_id: number; name: Names }[] }
export interface FormAccount { phone: string | null; fullName: string; accountType: "personal" | "company"; hasCompany: boolean }
interface Props { userId: string; refs: FormRefs; account: FormAccount; cost: number; days: number; balance: number; maxImages: number; maxVideos: number; mediaEnabled: boolean; free?: boolean }
const TYPES = ["apartment", "house", "land", "commercial", "other"] as const;
const HAS = { building: ["apartment", "house"], rooms: ["apartment", "house", "commercial"], area: ["apartment", "house", "commercial", "other"], land: ["house", "land"], floor: ["apartment", "commercial"], totalFloors: ["apartment", "house", "commercial"], renovated: ["apartment", "house", "commercial"], deed: ["apartment", "house", "land", "commercial"] } as Record<string, string[]>;
const cls = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-ink outline-none focus:border-navy focus:ring-2 focus:ring-amber/40 max-md:min-h-10 max-md:py-1.5 max-md:text-base max-md:placeholder:text-sm";
const num = (v: string) => (v.trim() === "" ? undefined : Number(v.replace(",", ".")));
interface Picked { file: File; kind: "image" | "video"; preview: string }

export default function ListingForm({ userId, refs, account, cost, days, balance, maxImages, maxVideos, mediaEnabled, free = false }: Props) {
  const { t, lang } = useI18n(); const router = useRouter(); const fileInput = useRef<HTMLInputElement>(null);
  const blank = () => ({ tx: "sale", period: "monthly", type: "apartment", building: "new", title: "", description: "", price: "", rooms: "", area: "", land: "", floor: "", totalFloors: "", renovated: false, deed: false, city: "", district: "", metro: "", address: "", contactName: account.fullName, contactPhone: account.phone ?? "", whatsapp: "", autoRenew: true, accountType: account.accountType, companyName: "", voen: "" });
  const [f, setF] = useState(blank);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null); const [files, setFiles] = useState<Picked[]>([]);
  const [busy, setBusy] = useState(false); const [step, setStep] = useState(""); const [err, setErr] = useState("");
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));
  const show = (k: string) => HAS[k].includes(f.type);
  const name = (n: Names) => (n as unknown as Record<string, string | undefined>)[lang] || n.az;
  const city = refs.cities.find((c) => String(c.id) === f.city); const isBaku = city?.slug === "baki";
  const districts = useMemo(() => (city ? refs.districts.filter((d) => d.city_id === city.id) : []), [city, refs.districts]);
  const metros = useMemo(() => (city ? refs.metro.filter((m) => m.city_id === city.id) : []), [city, refs.metro]);
  const mapOk = pinMapConfig().ok; const afford = free || balance >= cost; const needCompany = f.accountType === "company" && !account.hasCompany;
  const counts = { image: files.filter((x) => x.kind === "image").length, video: files.filter((x) => x.kind === "video").length };

  // The draft is saved when the customer presses "buy" (PayButton) and restored when they come back to this page.
  const [restored, setRestored] = useState<"all" | "textOnly" | null>(null);
  const latest = useRef({ f, pin, files }); latest.current = { f, pin, files };
  useEffect(() => setDraftSaver(async () => {
    const { f, pin, files } = latest.current;
    if (hasContent(f, pin, files.length)) await writeDraft(userId, { savedAt: Date.now(), fields: f, pin, files: files.map(({ file, kind }) => ({ file, kind })) });
  }), [userId]);
  useEffect(() => {
    let off = false;
    void readDraft<typeof f>(userId).then((d) => {
      if (off || !d) return;
      setF((s) => ({ ...s, ...d.fields })); setPin(d.pin);
      setFiles(d.files.map((x) => ({ ...x, preview: x.kind === "image" ? URL.createObjectURL(x.file) : "" })));
      setRestored(d.filesLost ? "textOnly" : "all");
    });
    return () => { off = true; };
  }, [userId]);
  function discardDraft() {
    files.forEach((x) => x.preview && URL.revokeObjectURL(x.preview));
    setF(blank()); setPin(null); setFiles([]); setErr(""); setRestored(null); void deleteDraft(userId);
  }

  function addFiles(list: FileList | null) {
    if (!list) return; const next = [...files]; let bad = "";
    for (const file of Array.from(list)) {
      const kind = kindOf(file.type); if (!kind || !extOf(file.type) || file.size > maxBytes(kind)) { bad = t("f.err.file", { name: file.name }); continue; }
      if (next.filter((x) => x.kind === kind).length >= (kind === "image" ? maxImages : maxVideos)) { bad = t("f.err.limit"); continue; }
      next.push({ file, kind, preview: kind === "image" ? URL.createObjectURL(file) : "" });
    }
    setFiles(next); setErr(bad); if (fileInput.current) fileInput.current.value = "";
  }
  const removeFile = (i: number) => { const x = files[i]; if (x.preview) URL.revokeObjectURL(x.preview); setFiles(files.filter((_, j) => j !== i)); };

  function validate(): string {
    if (f.title.trim().length < 5 || f.title.trim().length > 150) return t("f.err.title");
    if (f.description.trim().length < 10) return t("f.err.desc");
    const price = num(f.price); if (!price || price <= 0) return t("f.err.price");
    if (!f.city) return t("f.err.city");
    if (mapOk && !pin) return t("f.err.pin");
    if (!normalizePhone(f.contactPhone)) return t("auth.err.phone");
    if (f.whatsapp.trim() && !normalizePhone(f.whatsapp)) return t("auth.err.phone");
    if (needCompany && (f.companyName.trim().length < 2 || !/^[0-9]{10}$/.test(f.voen))) return t("f.err.company");
    if (f.tx === "rent" && !f.period) return t("f.err.period");
    const fl = show("floor") ? num(f.floor) : undefined, tf = show("totalFloors") ? num(f.totalFloors) : undefined;
    if (fl != null && tf != null && fl > tf) return t("f.err.floors");
    return "";
  }
  function explain(m: string): string {
    if (/insufficient_credits/.test(m)) return t("f.err.credits"); if (/phone_required|invalid_phone/.test(m)) return t("auth.err.phone");
    if (/user_blocked/.test(m)) return t("f.err.blocked"); if (/company/.test(m)) return t("f.err.company"); if (/not_authenticated/.test(m)) return t("f.err.auth");
    return t("auth.err.generic");
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); const v = validate(); if (v) return setErr(v);
    setBusy(true); setErr(""); const sb = createClient(); const phone = normalizePhone(f.contactPhone)!;
    try {
      if (!account.phone || needCompany) {
        setStep(t("f.step.profile"));
        const { error } = await sb.rpc("complete_profile", { p_phone: account.phone ?? phone, p_full_name: f.contactName.trim() || undefined, p_account_type: !account.phone ? f.accountType : undefined, p_company_name: needCompany ? f.companyName.trim() : undefined, p_voen: needCompany ? f.voen : undefined });
        if (error) throw new Error(error.message);
      }
      setStep(t("f.step.create"));
      const body = { transaction_type: f.tx, rent_period: f.tx === "rent" ? f.period : undefined, property_type: f.type, building_type: show("building") && f.building ? f.building : undefined, title: f.title.trim(), description: f.description.trim(), price: num(f.price),
        rooms: show("rooms") ? num(f.rooms) : undefined, area_m2: show("area") ? num(f.area) : undefined, land_area_sot: show("land") ? num(f.land) : undefined, floor: show("floor") ? num(f.floor) : undefined, total_floors: show("totalFloors") ? num(f.totalFloors) : undefined,
        is_renovated: show("renovated") ? f.renovated : false, has_title_deed: show("deed") ? f.deed : false, city_id: Number(f.city), district_id: isBaku && f.district ? Number(f.district) : undefined, metro_station_id: isBaku && f.metro ? Number(f.metro) : undefined,
        address: f.address.trim() || undefined, latitude: pin?.lat, longitude: pin?.lng, contact_name: f.contactName.trim() || undefined, contact_phone: phone, whatsapp_phone: f.whatsapp.trim() ? normalizePhone(f.whatsapp) : undefined, auto_renew: f.autoRenew };
      const { data: id, error } = await sb.rpc("create_listing", { p: body });
      if (error || typeof id !== "string") throw new Error(error?.message ?? "failed");
      await deleteDraft(userId); // the listing now exists: do not offer it again
      void fetch("/api/notify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "listing_created", id }), keepalive: true }).catch(() => {}); // Telegram
      if (files.length && mediaEnabled) {
        setStep(t("f.step.upload"));
        try { await upload(id); } catch { router.push("/my-listings?created=1&media=failed"); router.refresh(); return; } // the listing exists and is paid: do not lose it
      }
      router.push("/my-listings?created=1"); router.refresh();
    } catch (x) { setErr(explain(x instanceof Error ? x.message : "")); setBusy(false); setStep(""); }
  }
  async function upload(listingId: string) {
    const res = await fetch("/api/media/presign", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ listingId, files: files.map((x) => ({ contentType: x.file.type, size: x.file.size })) }) });
    const j = (await res.json()) as { ok: boolean; files?: { key: string; type: string; url: string }[] }; if (!res.ok || !j.ok || !j.files) throw new Error("presign");
    const sb = createClient();
    for (let i = 0; i < files.length; i++) {
      const put = await fetch(j.files[i].url, { method: "PUT", headers: { "Content-Type": files[i].file.type }, body: files[i].file }); if (!put.ok) throw new Error("upload");
      const { error } = await sb.from("listing_media").insert({ listing_id: listingId, type: j.files[i].type, r2_key: j.files[i].key, sort_order: i, size_bytes: files[i].file.size }); if (error) throw new Error(error.message);
    }
  }
  const opt = (v: string, label: string) => <option key={v} value={v}>{label}</option>;
  const label = "block text-sm font-medium text-ink";
  const flN = show("floor") ? num(f.floor) : undefined, tfN = show("totalFloors") ? num(f.totalFloors) : undefined;
  const floorBad = flN != null && tfN != null && flN > tfN;
  return (<form onSubmit={submit} className="space-y-6 max-md:space-y-4" noValidate>
    {restored && <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber/40 bg-amber/10 p-3 text-sm text-navy">
      <span>{t(restored === "textOnly" ? "f.draftNoFiles" : "f.draftRestored")}</span><button type="button" onClick={discardDraft} className="font-semibold underline">{t("f.draftClear")}</button></div>}
    <section className="grid gap-4 sm:grid-cols-2 max-md:gap-3">
      <label className={label}>{t("f.tx")}<select className={cls} value={f.tx} onChange={(e) => set("tx", e.target.value)}>{opt("sale", t("tx.sale"))}{opt("rent", t("tx.rent"))}</select></label>
      {f.tx === "rent" ? <label className={label}>{t("f.period")}<select className={cls} value={f.period} onChange={(e) => set("period", e.target.value)}>{opt("monthly", t("f.monthly"))}{opt("daily", t("f.daily"))}</select></label> : <span />}
      <label className={label}>{t("search.type")}<select className={cls} value={f.type} onChange={(e) => set("type", e.target.value)}>{TYPES.map((x) => opt(x, t(x === "house" ? "ty.yard-house" : `ty.${x}`)))}</select></label>
      {show("building") && <label className={label}>{t("search.building")}<select className={cls} value={f.building} onChange={(e) => set("building", e.target.value)}>{opt("new", t("bt.new"))}{opt("old", t("bt.old"))}</select></label>}
    </section>
    <section className="space-y-4 max-md:space-y-3">
      <label className={label}>{t("f.title")}<input className={cls} value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={150} /></label>
      <label className={label}>{t("f.desc")}<textarea className={cls} rows={5} value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={5000} /></label>
    </section>
    <section className="grid gap-4 sm:grid-cols-2 max-md:gap-3 lg:grid-cols-3">
      <label className={label}>{t("f.price")}<input className={cls} inputMode="decimal" value={f.price} onChange={(e) => set("price", e.target.value)} /></label>
      {show("rooms") && <label className={label}>{t("search.rooms")}<input className={cls} inputMode="numeric" value={f.rooms} onChange={(e) => set("rooms", e.target.value)} /></label>}
      {show("area") && <label className={label}>{t("f.area")}<input className={cls} inputMode="decimal" value={f.area} onChange={(e) => set("area", e.target.value)} /></label>}
      {show("land") && <label className={label}>{t("f.land")}<input className={cls} inputMode="decimal" value={f.land} onChange={(e) => set("land", e.target.value)} /></label>}
      {show("floor") && <label className={label}>{t("f.floor")}<input className={`${cls} ${floorBad ? "border-red-500" : ""}`} inputMode="numeric" aria-invalid={floorBad} value={f.floor} onChange={(e) => set("floor", e.target.value)} />{floorBad && <span role="alert" className="mt-1 block text-xs text-red-600">{t("f.err.floors")}</span>}</label>}
      {show("totalFloors") && <label className={label}>{t("f.totalFloors")}<input className={`${cls} ${floorBad ? "border-red-500" : ""}`} inputMode="numeric" value={f.totalFloors} onChange={(e) => set("totalFloors", e.target.value)} /></label>}
    </section>
    <section className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink">
      {show("renovated") && <label className="flex items-center gap-2"><input type="checkbox" checked={f.renovated} onChange={(e) => set("renovated", e.target.checked)} />{t("f.renovated")}</label>}
      {show("deed") && <label className="flex items-center gap-2"><input type="checkbox" checked={f.deed} onChange={(e) => set("deed", e.target.checked)} />{t("f.deed")}</label>}
    </section>
    <section className="space-y-4 max-md:space-y-3">
      <div className="grid gap-4 sm:grid-cols-3 max-md:gap-3">
        <label className={label}>{t("f.city")}<select className={cls} value={f.city} onChange={(e) => { const c = refs.cities.find((x) => String(x.id) === e.target.value); const baku = c?.slug === "baki"; setF((s) => ({ ...s, city: e.target.value, district: baku ? String(refs.districts.find((d) => d.city_id === c!.id)?.id ?? "") : "", metro: baku ? String(refs.metro.find((m) => m.city_id === c!.id)?.id ?? "") : "" })); }}>{opt("", "—")}{refs.cities.map((c) => opt(String(c.id), name(c.name)))}</select></label>
        {isBaku && <label className={label}>{t("f.district")}<select className={cls} value={f.district} onChange={(e) => set("district", e.target.value)}>{districts.map((d) => opt(String(d.id), name(d.name)))}</select></label>}
        {isBaku && <label className={label}>{t("f.metro")}<select className={cls} value={f.metro} onChange={(e) => set("metro", e.target.value)}>{metros.map((m) => opt(String(m.id), name(m.name)))}</select></label>}
      </div>
      <label className={label}>{t("f.address")}<input className={cls} value={f.address} onChange={(e) => set("address", e.target.value)} /></label>
      <div><p className={label}>{t("f.pin")}</p><div className="mt-1"><LocationPinPicker value={pin} onPick={setPin} /></div></div>
    </section>
    <section className="space-y-3">
      <p className={label}>{t("f.media")}</p>
      {!mediaEnabled ? <p role="status" className="rounded-lg border border-line bg-soft p-3 text-sm text-mute">{t("f.mediaOff")}</p> : (<>
        <input ref={fileInput} type="file" accept={ACCEPT} multiple onChange={(e) => addFiles(e.target.files)} className="block w-full text-sm text-mute file:mr-3 file:rounded-lg file:border-0 file:bg-navy file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white" />
        <p className="text-xs text-mute">{t("f.mediaHint", { i: maxImages, v: maxVideos })} ({counts.image}/{maxImages}, {counts.video}/{maxVideos})</p>
        {files.length > 0 && <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">{files.map((x, i) => <li key={i} className="relative aspect-square overflow-hidden rounded-lg border border-line bg-soft">
          {x.preview ? <img src={x.preview} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center p-1 text-center text-xs text-mute">▶ {x.file.name}</span>}
          <button type="button" onClick={() => removeFile(i)} aria-label={t("f.remove")} className="absolute right-1 top-1 h-6 w-6 rounded-full bg-navy/80 text-xs text-white">×</button></li>)}</ul>}</>)}
    </section>
    <section className="grid gap-4 sm:grid-cols-3 max-md:gap-3">
      <label className={label}>{t("f.contactName")}<input className={cls} value={f.contactName} onChange={(e) => set("contactName", e.target.value)} autoComplete="name" /></label>
      <label className={label}>{t("f.contactPhone")}<input className={cls} type="tel" inputMode="tel" value={f.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} placeholder="+994 50 123 45 67" /></label>
      <label className={label}>{t("f.whatsapp")}<input className={cls} type="tel" inputMode="tel" value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} /></label>
    </section>
    {!account.phone && account.accountType === "personal" && <section className="rounded-lg border border-line bg-soft p-3 text-sm"><p className="mb-2 text-mute">{t("f.profileNeeded")}</p><div className="flex gap-4">{(["personal", "company"] as const).map((x) => <label key={x} className="flex items-center gap-2"><input type="radio" name="acc" checked={f.accountType === x} onChange={() => set("accountType", x)} />{t(`f.acc.${x}`)}</label>)}</div></section>}
    {needCompany && <section className="grid gap-4 sm:grid-cols-2 max-md:gap-3"><label className={label}>{t("f.companyName")}<input className={cls} value={f.companyName} onChange={(e) => set("companyName", e.target.value)} /></label><label className={label}>{t("f.voen")}<input className={cls} inputMode="numeric" maxLength={10} value={f.voen} onChange={(e) => set("voen", e.target.value)} /></label></section>}
    <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={f.autoRenew} onChange={(e) => set("autoRenew", e.target.checked)} />{t("f.autoRenew")}</label>
    <div className="space-y-2 border-t border-line pt-5">
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      {!afford && <p role="status" className="rounded-lg border border-amber/40 bg-amber/10 p-3 text-sm text-navy">{t("cr.low", { n: cost })} <Link href="#credits" className="font-semibold underline">{t("cr.buyNow")}</Link></p>}
      <button disabled={busy || !afford} className="w-full rounded-lg bg-amber px-5 py-3.5 font-semibold text-navy transition hover:brightness-95 active:scale-[.99] max-md:py-2.5 max-md:text-sm disabled:cursor-not-allowed disabled:opacity-50">{busy ? step || "…" : t("f.submit")}</button>
      <p className="text-xs text-mute">{free ? t("f.adminFree") : t("f.submitNote", { n: cost, d: days })}</p>
    </div>
  </form>);
}
