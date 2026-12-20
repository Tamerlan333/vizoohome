import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { firstTime, isFreshUser, notify, who } from "@/lib/telegram";
/** OAuth (Google) and email-confirmation links land here; exchanges the code for a session. */
export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const next = searchParams.get("next") ?? "/profile";
  const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/profile"; // no open redirect
  const code = searchParams.get("code"); const sb = await createClient();
  if (code && sb) { const { error } = await sb.auth.exchangeCodeForSession(code); if (!error) {
    const { data: { user } } = await sb.auth.getUser(); // Google sign-up or email confirmation: report brand-new accounts only
    if (user && isFreshUser(user.created_at) && firstTime(`reg:${user.id}`)) await notify({ emoji: "👤", title: "Yeni istifadəçi qeydiyyatdan keçdi", fields: { İstifadəçi: who(user), Üsul: user.app_metadata?.provider } });
    return NextResponse.redirect(`${origin}${safe}`);
  } }
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
