import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { extOf, kindOf, maxBytes } from "@/lib/media";
import { presignUpload, r2Configured } from "@/lib/r2";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
const json = (b: object, status = 200) => NextResponse.json(b, { status, headers: { "Cache-Control": "no-store" } });
interface FileIn { contentType?: unknown; size?: unknown }
/** Browser -> here -> presigned R2 PUT URLs. Only the listing's owner, only allowed types/sizes/counts, keys always "listings/<id>/<uuid>.<ext>". */
export async function POST(req: Request) {
  if (!r2Configured()) return json({ ok: false, error: "not_configured" }, 503);
  const sb = await createClient(); const { data: u } = (await sb?.auth.getUser()) ?? { data: { user: null } };
  if (!sb || !u.user) return json({ ok: false, error: "auth" }, 401);
  const b = (await req.json().catch(() => null)) as { listingId?: unknown; files?: unknown } | null;
  const listingId = typeof b?.listingId === "string" && /^[0-9a-f-]{36}$/i.test(b.listingId) ? b.listingId : null;
  const files = Array.isArray(b?.files) ? (b!.files as FileIn[]).slice(0, 40) : [];
  if (!listingId || !files.length) return json({ ok: false, error: "invalid" }, 400);
  const { data: own } = await sb.from("listings").select("id").eq("id", listingId).eq("owner_id", u.user.id).maybeSingle();
  if (!own) return json({ ok: false, error: "forbidden" }, 403);
  const [{ data: s }, { data: have }] = await Promise.all([sb.from("app_settings").select("max_images,max_videos").single(), sb.from("listing_media").select("type").eq("listing_id", listingId)]);
  const left = { image: (s?.max_images ?? 20) - (have ?? []).filter((m) => m.type === "image").length, video: (s?.max_videos ?? 2) - (have ?? []).filter((m) => m.type === "video").length };
  const out: { key: string; type: string; contentType: string; url: string }[] = [];
  for (const f of files) {
    const ct = typeof f.contentType === "string" ? f.contentType : "", size = typeof f.size === "number" ? f.size : 0, kind = kindOf(ct), ext = extOf(ct);
    if (!kind || !ext || !Number.isFinite(size) || size <= 0 || size > maxBytes(kind)) return json({ ok: false, error: "invalid_file" }, 400);
    if (--left[kind] < 0) return json({ ok: false, error: "limit" }, 400);
    const key = `listings/${listingId}/${randomUUID()}.${ext}`;
    out.push({ key, type: kind, contentType: ct, url: await presignUpload(key, ct, size) });
  }
  return json({ ok: true, files: out });
}
