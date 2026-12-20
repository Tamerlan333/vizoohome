"use client";
import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./env";
/** Browser client (use in "use client" components). */
export const createClient = () => createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
