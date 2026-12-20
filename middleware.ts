import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigured } from "@/lib/supabase/env";
/** Keeps the Supabase session cookie fresh. Does nothing until Supabase is configured. */
export async function middleware(req: NextRequest) {
  if (!supabaseConfigured) return NextResponse.next();
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await sb.auth.getUser();
  // /admin needs a session (roles are checked again server-side in the layout, every action and the database).
  if (!data.user && req.nextUrl.pathname.startsWith("/admin")) { const url = req.nextUrl.clone(); url.pathname = "/login"; url.search = "?next=/admin"; return NextResponse.redirect(url); }
  if (req.nextUrl.pathname.startsWith("/admin")) res.headers.set("Cache-Control", "no-store");
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|studio|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"] };
