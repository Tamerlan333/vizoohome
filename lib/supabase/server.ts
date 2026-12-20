import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigured } from "./env";
/** Server client (Server Components, Server Actions, Route Handlers). Returns null while Supabase is not configured. */
export async function createClient() {
  if (!supabaseConfigured) return null;
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => { try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* called from a Server Component: middleware refreshes the session */ } },
    },
  });
}
/** The signed-in user, or null (also null when Supabase is not configured). Validates the token with Supabase. */
export async function getUser() {
  const sb = await createClient(); if (!sb) return null;
  const { data } = await sb.auth.getUser(); return data.user ?? null;
}
