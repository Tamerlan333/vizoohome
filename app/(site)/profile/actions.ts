"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { notify } from "@/lib/telegram";
export async function signOut() { const sb = await createClient(); if (sb) await sb.auth.signOut(); redirect("/"); }
export async function updateName(formData: FormData) {
  const sb = await createClient(); if (!sb) return;
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const { data, error } = await sb.auth.updateUser({ data: { full_name: name } });
  if (!error) await notify({ emoji: "✏️", title: "İstifadəçi profilini yenilədi", fields: { Yeni_ad: name, Email: data.user?.email, Telefon: data.user?.phone } });
  redirect("/profile");
}
