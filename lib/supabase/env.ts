/** Supabase public config. Both values are safe for the browser (the anon/publishable key is protected by Row Level Security). */
/** Only the origin is kept, so a pasted ".../rest/v1/" or trailing slash (the dashboard shows the REST URL) still works. */
const origin = (u: string) => { try { return u ? new URL(u.trim()).origin : ""; } catch { return ""; } };
export const SUPABASE_URL = origin(process.env.NEXT_PUBLIC_SUPABASE_URL || "");
export const SUPABASE_ANON_KEY = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
/** False until both env vars are set. While false, auth pages show a "not configured" notice instead of crashing. */
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
