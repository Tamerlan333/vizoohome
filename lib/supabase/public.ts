import "server-only";
import { createClient as createSbClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./env";
/** Cookie-less anon client for PUBLIC reads (listings page, sitemap). Row Level Security shows only approved, unexpired listings. */
export const createPublicClient = () => createSbClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
