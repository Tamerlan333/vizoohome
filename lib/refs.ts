import "server-only";
import { supabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
/** Reference data (cities, Baku districts, metro stations) from Supabase. Small and rarely changes: cached in memory for 5 minutes. */
export interface Names { az: string; ru?: string; en?: string }
export interface City { id: number; slug: string; name: Names }
export interface District { id: number; city_id: number; slug: string; name: Names }
export interface Metro { id: number; city_id: number; slug: string; name: Names }
export interface Refs { cities: City[]; districts: District[]; metro: Metro[] }
type Row = { id: number; slug: string; name_az: string; name_ru: string | null; name_en: string | null; city_id?: number };
const names = (r: Row): Names => ({ az: r.name_az, ru: r.name_ru ?? undefined, en: r.name_en ?? undefined });
let cache: { at: number; refs: Refs } | null = null;
export async function getRefs(): Promise<Refs> {
  if (!supabaseConfigured) return { cities: [], districts: [], metro: [] };
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.refs;
  const sb = createPublicClient();
  const [c, d, m] = await Promise.all([sb.from("cities").select("id,slug,name_az,name_ru,name_en").order("sort_order").order("name_az"), sb.from("districts").select("id,city_id,slug,name_az,name_ru,name_en").order("name_az"), sb.from("metro_stations").select("id,city_id,slug,name_az,name_ru,name_en").order("name_az")]);
  if (c.error || d.error || m.error) return cache?.refs ?? { cities: [], districts: [], metro: [] };
  const refs: Refs = { cities: (c.data as Row[]).map((r) => ({ id: r.id, slug: r.slug, name: names(r) })), districts: (d.data as Row[]).map((r) => ({ id: r.id, city_id: r.city_id!, slug: r.slug, name: names(r) })), metro: (m.data as Row[]).map((r) => ({ id: r.id, city_id: r.city_id!, slug: r.slug, name: names(r) })) };
  cache = { at: Date.now(), refs }; return refs;
}
