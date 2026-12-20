import "server-only";
import { createClient } from "@/lib/supabase/server";
/** The signed-in user's own data (Row Level Security limits every query to their rows). */
export interface Settings { listing_cost: number; listing_days: number; max_images: number; max_videos: number }
export interface Pack { id: number; name: string; price_azn: number; credits: number }
export interface AccountInfo { userId: string; email: string | null; phone: string | null; fullName: string; accountType: "personal" | "company"; hasCompany: boolean; blocked: boolean; balance: number }
const DEFAULT_SETTINGS: Settings = { listing_cost: 5, listing_days: 30, max_images: 20, max_videos: 2 };
export async function getSettings(): Promise<Settings> {
  const sb = await createClient(); if (!sb) return DEFAULT_SETTINGS;
  const { data } = await sb.from("app_settings").select("listing_cost,listing_days,max_images,max_videos").single(); return data ?? DEFAULT_SETTINGS;
}
export async function getPackages(): Promise<Pack[]> {
  const sb = await createClient(); if (!sb) return [];
  const { data } = await sb.from("credit_packages").select("id,name,price_azn,credits").eq("is_active", true).order("sort_order"); return (data ?? []).map((p) => ({ ...p, price_azn: Number(p.price_azn) }));
}
export async function getAccount(userId: string, email: string | null): Promise<AccountInfo> {
  const sb = (await createClient())!;
  const [p, w, c] = await Promise.all([sb.from("profiles").select("full_name,phone,account_type,is_blocked").eq("id", userId).maybeSingle(), sb.from("wallets").select("balance").eq("user_id", userId).maybeSingle(), sb.from("companies").select("owner_id").eq("owner_id", userId).maybeSingle()]);
  return { userId, email, phone: p.data?.phone ?? null, fullName: p.data?.full_name ?? "", accountType: (p.data?.account_type as "personal" | "company") ?? "personal", hasCompany: Boolean(c.data), blocked: Boolean(p.data?.is_blocked), balance: w.data?.balance ?? 0 };
}
export type ListingStatus = "pending" | "approved" | "rejected" | "paused";
export interface MyListing { id: string; slug: string; title: string; status: ListingStatus; pause_reason: string | null; rejection_reason: string | null; price: number; currency: string; transaction_type: string; expires_at: string | null; created_at: string; cover: string | null }
export async function getMyListings(userId: string): Promise<MyListing[]> {
  const sb = (await createClient())!;
  const { data } = await sb.from("listings").select("id,slug,title,status,pause_reason,rejection_reason,price,currency,transaction_type,expires_at,created_at,listing_media(type,r2_key,sort_order)").eq("owner_id", userId).order("created_at", { ascending: false }).limit(200);
  return (data ?? []).map((r) => { const imgs = ((r.listing_media ?? []) as { type: string; r2_key: string; sort_order: number }[]).filter((m) => m.type === "image").sort((a, b) => a.sort_order - b.sort_order);
    return { id: r.id, slug: r.slug, title: r.title, status: r.status as ListingStatus, pause_reason: r.pause_reason, rejection_reason: r.rejection_reason, price: Number(r.price), currency: r.currency, transaction_type: r.transaction_type, expires_at: r.expires_at, created_at: r.created_at, cover: imgs[0]?.r2_key ?? null }; });
}
