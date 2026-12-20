import "server-only";
import { createClient as createSbClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";
/** SERVER ONLY, bypasses Row Level Security. Used for exactly one thing: the verified ePoint callback (complete_payment).
 *  SUPABASE_SERVICE_ROLE_KEY must never get a NEXT_PUBLIC_ prefix and must never reach the browser. */
export const adminConfigured = () => Boolean(SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
export const createAdminClient = () => createSbClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || "", { auth: { persistSession: false, autoRefreshToken: false } });
