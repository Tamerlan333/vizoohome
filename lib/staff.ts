import "server-only";
import { notFound, redirect } from "next/navigation";
import { createClient, getUser } from "@/lib/supabase/server";

/** Roles live in public.profiles.role. Users cannot write that column (column-level grants), only admin_set_user() can. */
export type Role = "user" | "moderator" | "admin";

/** The signed-in user's role (blocked users count as "user"). Read through the user's own RLS-bound session. */
export async function getRole(userId: string): Promise<Role> {
  const sb = await createClient(); if (!sb) return "user";
  const { data } = await sb.from("profiles").select("role,is_blocked").eq("id", userId).maybeSingle();
  if (!data || data.is_blocked) return "user";
  return data.role === "admin" || data.role === "moderator" ? data.role : "user";
}

/** Page/action guard. Not signed in -> login; signed in without the role -> 404 (does not reveal the admin area exists). */
export async function requireRole(min: "staff" | "admin", next = "/admin") {
  const user = await getUser(); if (!user) redirect(`/login?next=${next}`);
  const role = await getRole(user.id);
  if (min === "admin" ? role !== "admin" : role === "user") notFound();
  return { user, role };
}
