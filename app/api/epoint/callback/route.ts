import { NextResponse } from "next/server";
import { epointConfig } from "@/lib/epoint/config";
import { onPaymentResult } from "@/lib/epoint/handlers";
import { decodeData, verifySignature } from "@/lib/epoint/sign";
import type { EpointResult } from "@/lib/epoint/types";
export const dynamic = "force-dynamic";
/** ePoint's server-to-server result (the "result_url"). Set it in your ePoint merchant account:
 *  https://YOUR-DOMAIN/api/epoint/callback  (public URL: use a tunnel such as ngrok in development). */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const data = form?.get("data"), signature = form?.get("signature");
  if (!verifySignature(data, signature, epointConfig().privateKey)) return NextResponse.json({ ok: false }, { status: 400 }); // forged or misconfigured
  const result = decodeData<EpointResult>(data as string);
  if (!result?.status) return NextResponse.json({ ok: false }, { status: 400 });
  const outcome = await onPaymentResult(result);
  if (outcome === "retry") return NextResponse.json({ ok: false }, { status: 500 }); // 5xx: ePoint can call again
  if (outcome === "reject") return NextResponse.json({ ok: false }, { status: 400 });
  return NextResponse.json({ ok: true });
}
