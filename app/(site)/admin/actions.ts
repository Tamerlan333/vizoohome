"use server";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { notify, who } from "@/lib/telegram";
const UUID = /^[0-9a-f-]{36}$/i;
const back = (path: string, q: string) => redirect(`${path}${q ? `?${q}` : ""}`);

/** Every action re-checks the role on the server (a layout check does not protect server actions) and then calls a
 *  database function that checks it a third time (private.is_staff / is_admin). */
export async function moderate(formData: FormData) {
  await requireRole("staff");
  const id = String(formData.get("id") ?? ""), approve = formData.get("decision") === "approve", reason = String(formData.get("reason") ?? "").trim().slice(0, 500);
  if (!UUID.test(id)) back("/admin", "");
  if (!approve && reason.length < 3) back("/admin", "err=reason");
  const sb = (await createClient())!;
  const { data: l } = await sb.from("listings").select("title").eq("id", id).maybeSingle();
  const { error } = await sb.rpc("moderate_listing", { p_listing: id, p_approve: approve, p_reason: approve ? undefined : reason });
  if (!error) { const { data: { user } } = await sb.auth.getUser(); await notify({ emoji: approve ? "✅" : "❌", title: approve ? "Elan təsdiqləndi" : "Elan rədd edildi", fields: { Başlıq: l?.title, Səbəb: approve ? undefined : reason, Moderator: who(user) } }); }
  back("/admin", error ? "err=failed" : `done=${approve ? "approved" : "rejected"}`);
}

export async function setUser(formData: FormData) {
  await requireRole("admin", "/admin/users");
  const id = String(formData.get("id") ?? ""), q = String(formData.get("q") ?? "").slice(0, 100), op = String(formData.get("op") ?? "");
  const path = "/admin/users", keep = q ? `q=${encodeURIComponent(q)}&` : "";
  if (!UUID.test(id)) back(path, "");
  const sb = (await createClient())!;
  let error;
  if (op === "role") { const role = String(formData.get("role")); if (!["user", "moderator", "admin"].includes(role)) back(path, keep); ({ error } = await sb.rpc("admin_set_user", { p_user: id, p_role: role })); }
  else if (op === "block" || op === "unblock") ({ error } = await sb.rpc("admin_set_user", { p_user: id, p_blocked: op === "block" }));
  else if (op === "credits") {
    const n = Math.trunc(Number(formData.get("amount")));
    if (!Number.isFinite(n) || n === 0 || Math.abs(n) > 100000) back(path, `${keep}err=amount`);
    ({ error } = await sb.rpc("admin_adjust_credits", { p_user: id, p_amount: n, p_note: String(formData.get("note") ?? "").trim().slice(0, 200) || "admin" }));
  } else back(path, keep);
  if (!error) { const { data: { user } } = await sb.auth.getUser(); const { data: t } = await sb.from("profiles").select("full_name,email").eq("id", id).maybeSingle();
    await notify({ emoji: "🛠", title: "Admin istifadəçini dəyişdi", fields: { Əməliyyat: op === "role" ? `rol → ${formData.get("role")}` : op === "credits" ? `kredit ${formData.get("amount")}` : op, İstifadəçi: [t?.full_name, t?.email].filter(Boolean).join(" · "), Admin: who(user) } }); }
  back(path, `${keep}${error ? `err=${/cannot_modify_self/.test(error.message) ? "self" : /insufficient/.test(error.message) ? "balance" : "failed"}` : "ok=1"}`);
}
