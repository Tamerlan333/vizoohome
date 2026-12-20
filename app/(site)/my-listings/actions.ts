"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { notify, who } from "@/lib/telegram";
const UUID = /^[0-9a-f-]{36}$/i;
type Op = "pause" | "resume" | "resubmit" | "delete";
/** Owner actions go through the database functions (they enforce ownership, credits and status rules). */
export async function listingAction(formData: FormData) {
  const op = String(formData.get("op")) as Op, id = String(formData.get("id") ?? ""), tab = String(formData.get("tab") ?? "approved");
  if (!UUID.test(id) || !["pause", "resume", "resubmit", "delete"].includes(op)) redirect("/my-listings");
  const sb = await createClient(); if (!sb) redirect("/login");
  const { data: before } = await sb.from("listings").select("title,status").eq("id", id).maybeSingle(); // read first: a deleted row is gone afterwards
  const { error } = op === "pause" ? await sb.rpc("pause_listing", { p_listing: id }) : op === "resume" ? await sb.rpc("resume_listing", { p_listing: id }) : op === "resubmit" ? await sb.rpc("submit_listing", { p_listing: id }) : await sb.from("listings").delete().eq("id", id);
  if (!error) { const { data: { user } } = await sb.auth.getUser(); await notify({ emoji: { pause: "⏸", resume: "▶️", resubmit: "🔁", delete: "🗑" }[op], title: { pause: "Elan dayandırıldı", resume: "Elan davam etdirildi", resubmit: "Elan yenidən təsdiqə göndərildi", delete: "Elan silindi" }[op], fields: { Başlıq: before?.title, "Əvvəlki status": before?.status, İstifadəçi: who(user) }, link: op === "delete" ? undefined : "/admin" }); }
  const code = error ? (/insufficient_credits/.test(error.message) ? "credits" : /paused_by_admin/.test(error.message) ? "admin" : "failed") : "";
  redirect(`/my-listings?tab=${encodeURIComponent(tab)}${code ? `&err=${code}` : ""}`);
}
