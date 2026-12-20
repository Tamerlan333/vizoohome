import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { FRESH_MS, firstTime, isFreshUser, notify, who } from "@/lib/telegram";
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f-]{36}$/i;
/** Browser-side events (the browser talks to Supabase directly, so the server only hears about them here).
 *  Nothing from the request body is trusted: the caller must be signed in and the facts come from the database. */
export async function POST(req: Request) {
  const sb = await createClient(); const { data: u } = (await sb?.auth.getUser()) ?? { data: { user: null } };
  if (!sb || !u.user) return NextResponse.json({ ok: false }, { status: 401 });
  const b = (await req.json().catch(() => null)) as { event?: unknown; id?: unknown } | null;
  if (b?.event === "register") {
    if (isFreshUser(u.user.created_at) && firstTime(`reg:${u.user.id}`)) await notify({ emoji: "👤", title: "Yeni istifadəçi qeydiyyatdan keçdi", fields: { İstifadəçi: who(u.user), Üsul: u.user.app_metadata?.provider } });
  } else if (b?.event === "listing_created" && typeof b.id === "string" && UUID.test(b.id)) {
    const { data: l } = await sb.from("listings").select("id,slug,title,price,currency,transaction_type,property_type,status,created_at,owner_id").eq("id", b.id).maybeSingle(); // RLS: only the owner (or staff) sees it
    if (l && l.owner_id === u.user.id && Date.now() - new Date(l.created_at).getTime() < FRESH_MS && firstTime(`lst:${l.id}`))
      await notify({ emoji: "🏠", title: "Yeni elan yaradıldı", fields: { Başlıq: l.title, Qiymət: `${l.price} ${l.currency}`, Növ: `${l.transaction_type} / ${l.property_type}`, Status: l.status, Sahib: who(u.user) }, link: "/admin" });
  } else return NextResponse.json({ ok: false }, { status: 400 });
  return NextResponse.json({ ok: true });
}
