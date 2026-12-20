import "server-only";
import { allSlugs as sanityAllSlugs, getByIds as sanityGetByIds, getBySlug as sanityGetBySlug, getRelated as sanityGetRelated, listPublished as sanityListPublished } from "@/lib/properties";
import { ABSERON_ID, CITIES, RAYONS, parentOf } from "@/lib/locations";
import { PAGE_SIZE } from "@/lib/query";
import { AZ_BOUNDS, polygonBBox, type GeoPolygon } from "@/lib/geo";
import { MAP_LIMIT, resolveMapResults, type MapProperty, type MapRaw, type MapResult } from "@/lib/map-query";
import { expandType, normalizeType, type Property } from "@/lib/property-utils";
import type { SearchParams } from "@/lib/search";
import { mediaUrl } from "@/lib/media";
import { getRefs, type Refs } from "@/lib/refs";
import { supabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
export { PAGE_SIZE };
/** The site's data source. With Supabase configured, listings come from the `listings` table (public RLS: approved and not expired).
 *  Without it, everything falls back to the previous Sanity source (which itself returns nothing while unconfigured). */
const COLS = "id,slug,transaction_type,property_type,building_type,title,description,price,currency,rooms,area_m2,floor,total_floors,is_renovated,has_title_deed,city_id,district_id,metro_station_id,address,latitude,longitude,listing_media(type,r2_key,sort_order)";
const DETAIL_COLS = `${COLS},contact_phone`;
interface Row { id: string; slug: string; transaction_type: "sale" | "rent"; property_type: string; building_type: "new" | "old" | null; title: string; description: string; price: number; currency: string; rooms: number | null; area_m2: number | null; floor: number | null; total_floors: number | null; is_renovated: boolean; has_title_deed: boolean; city_id: number; district_id: number | null; metro_station_id: number | null; address: string | null; latitude: number | null; longitude: number | null; contact_phone?: string; listing_media?: { type: "image" | "video"; r2_key: string; sort_order: number }[] }
const slugToSiteCity = (slug: string) => (CITIES.some((c) => c.id === `city-${slug}`) ? `city-${slug}` : RAYONS.some((r) => r.id === `rayon-${slug}`) ? `rayon-${slug}` : `city-${slug}`);
function toProperty(r: Row, refs: Refs, detail: boolean): Property {
  const city = refs.cities.find((c) => c.id === r.city_id), dist = refs.districts.find((d) => d.id === r.district_id), metro = refs.metro.find((m) => m.id === r.metro_station_id);
  const abseron = dist?.slug === "abseron"; // the site models Abşeron as its own region, not a Baku district
  const media = [...(r.listing_media ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const imgs = media.filter((m) => m.type === "image" && mediaUrl(m.r2_key)).map((m) => ({ url: mediaUrl(m.r2_key) }));
  const video = media.find((m) => m.type === "video" && mediaUrl(m.r2_key));
  const loc = (k: "az" | "ru" | "en") => [dist?.name[k] ?? dist?.name.az, city?.name[k] ?? city?.name.az].filter(Boolean).join(", ");
  return { _id: r.id, slug: r.slug, title: { az: r.title }, description: { az: r.description }, transaction: r.transaction_type, propertyType: r.property_type,
    cityId: abseron ? ABSERON_ID : city ? slugToSiteCity(city.slug) : "", districtId: dist && !abseron ? `dist-${dist.slug}` : undefined, metroIds: metro ? [`metro-${metro.slug}`] : undefined,
    address: r.address ?? undefined, price: Number(r.price), currency: r.currency, rooms: r.rooms ?? undefined, areaM2: r.area_m2 != null ? Number(r.area_m2) : undefined, floor: r.floor ?? undefined, totalFloors: r.total_floors ?? undefined,
    buildingType: r.building_type ?? undefined, repairStatus: r.is_renovated ? "repaired" : "unrepaired", hasTitleDeed: r.has_title_deed ? "yes" : "no", featured: false,
    photoCount: imgs.length, photos: detail ? imgs : imgs.slice(0, 5), videoUrl: video ? mediaUrl(video.r2_key) : null, lat: r.latitude, lng: r.longitude,
    place: { az: loc("az"), ru: loc("ru"), en: loc("en") }, ...(detail && r.contact_phone ? { contactPhone: r.contact_phone } : {}) };
}
const NONE = -1; // matches nothing
/** Translates the site's search filters (Sanity-style ids like "dist-nesimi") into Supabase column filters. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyFilters(q: any, f: Partial<SearchParams>, refs: Refs): any {
  if (f.transaction) q = q.eq("transaction_type", f.transaction);
  const districtSlugs = new Set<string>();
  for (const d of f.districts ?? []) districtSlugs.add(d === ABSERON_ID ? "abseron" : d.replace(/^dist-/, ""));
  for (const s of f.settlements ?? []) { const p = parentOf(s); if (p) districtSlugs.add(p === ABSERON_ID ? "abseron" : p.replace(/^dist-/, "")); } // no settlement column: match its district
  if (f.city === ABSERON_ID) districtSlugs.add("abseron");
  else if (f.city) { const c = refs.cities.find((x) => x.slug === f.city!.replace(/^(city|rayon)-/, "")); q = q.eq("city_id", c?.id ?? NONE); }
  if (districtSlugs.size) q = q.in("district_id", refs.districts.filter((d) => districtSlugs.has(d.slug)).map((d) => d.id).concat(NONE));
  if (f.metro?.length) q = q.in("metro_station_id", refs.metro.filter((m) => f.metro!.includes(`metro-${m.slug}`)).map((m) => m.id).concat(NONE));
  if (f.type) q = q.in("property_type", [...new Set(expandType(normalizeType(f.type)).map((t) => (t === "yard-house" || t === "villa" ? "house" : t)))]);
  if (f.building) q = q.eq("building_type", f.building);
  if (f.rooms) q = f.rooms >= 5 ? q.gte("rooms", 5) : q.eq("rooms", f.rooms);
  if (f.repair) q = q.eq("is_renovated", f.repair === "repaired");
  if (f.minPrice !== undefined) q = q.gte("price", f.minPrice); if (f.maxPrice !== undefined) q = q.lte("price", f.maxPrice);
  if (f.minArea !== undefined) q = q.gte("area_m2", f.minArea); if (f.maxArea !== undefined) q = q.lte("area_m2", f.maxArea);
  if (f.minFloor !== undefined) q = q.gte("floor", f.minFloor); if (f.maxFloor !== undefined) q = q.lte("floor", f.maxFloor);
  if (f.excludeFirstFloor) q = q.or("is_first_floor.is.null,is_first_floor.eq.false");
  if (f.excludeTopFloor && !f.topFloorOnly) q = q.or("is_top_floor.is.null,is_top_floor.eq.false");
  if (f.topFloorOnly) q = q.eq("is_top_floor", true);
  return q;
}
const ORDER = (q: any) => q.order("published_at", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }); // eslint-disable-line @typescript-eslint/no-explicit-any

export async function listPublished(f: Partial<SearchParams>) {
  if (!supabaseConfigured) return sanityListPublished(f);
  if (f.badLocation) return { rows: [] as Property[], total: 0 };
  const refs = await getRefs(), from = ((f.page ?? 1) - 1) * PAGE_SIZE;
  const { data, count, error } = await ORDER(applyFilters(createPublicClient().from("listings").select(COLS, { count: "exact" }), f, refs)).range(from, from + PAGE_SIZE - 1);
  if (error) { console.error("[listings] list", error.message); return { rows: [] as Property[], total: 0 }; }
  return { rows: (data as Row[]).map((r) => toProperty(r, refs, false)), total: count ?? 0 };
}
export async function getBySlug(slug: string): Promise<Property | null> {
  if (!supabaseConfigured) return sanityGetBySlug(slug);
  const { data } = await createPublicClient().from("listings").select(DETAIL_COLS).eq("slug", slug).maybeSingle();
  return data ? toProperty(data as unknown as Row, await getRefs(), true) : null;
}
export async function getRelated(p: Property): Promise<Property[]> {
  if (!supabaseConfigured) return sanityGetRelated(p);
  const refs = await getRefs();
  const { data } = await createPublicClient().from("listings").select(COLS).eq("transaction_type", p.transaction).eq("property_type", p.propertyType).neq("id", p._id).order("published_at", { ascending: false, nullsFirst: false }).limit(3);
  return ((data ?? []) as unknown as Row[]).map((r) => toProperty(r, refs, false));
}
export async function getByIds(ids: string[]): Promise<Property[]> {
  if (!supabaseConfigured) return sanityGetByIds(ids);
  const clean = ids.filter((i) => /^[0-9a-f-]{36}$/i.test(i)).slice(0, 100); if (!clean.length) return [];
  const refs = await getRefs();
  const { data } = await createPublicClient().from("listings").select(COLS).in("id", clean);
  return ((data ?? []) as unknown as Row[]).map((r) => toProperty(r, refs, false));
}
export async function allSlugs(): Promise<{ slug: string; _updatedAt: string }[]> {
  if (!supabaseConfigured) return sanityAllSlugs();
  const { data } = await createPublicClient().from("listings").select("slug,updated_at").limit(5000);
  return (data ?? []).map((r) => ({ slug: r.slug as string, _updatedAt: r.updated_at as string }));
}
/** Draw-to-search map: matching listings with coordinates inside the polygon's bounding box; the exact polygon test runs in code (resolveMapResults). */
export async function listMapListings(f: Partial<SearchParams>, polygon?: GeoPolygon | null): Promise<MapResult> {
  const refs = await getRefs(), [minLng, minLat, maxLng, maxLat] = polygon ? polygonBBox(polygon) : AZ_BOUNDS, sb = createPublicClient();
  const [inBox, missing] = await Promise.all([
    ORDER(applyFilters(sb.from("listings").select(COLS, { count: "exact" }), f, refs).gte("latitude", minLat).lte("latitude", maxLat).gte("longitude", minLng).lte("longitude", maxLng)).limit(MAP_LIMIT),
    applyFilters(sb.from("listings").select("id", { count: "exact", head: true }), f, refs).is("latitude", null)]);
  const items = ((inBox.data ?? []) as unknown as Row[]).map((r) => toProperty(r, refs, false)) as MapProperty[];
  const raw: MapRaw = { items, inBox: inBox.count ?? items.length, missingCoords: missing.count ?? 0 };
  return resolveMapResults(raw, polygon);
}
