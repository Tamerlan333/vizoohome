"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
/** Re-reads the server data a few times (e.g. while ePoint's callback is still on its way). */
export default function AutoRefresh({ times = 8, everyMs = 2500 }: { times?: number; everyMs?: number }) {
  const router = useRouter();
  useEffect(() => { let n = 0; const id = setInterval(() => { if (++n > times) clearInterval(id); else router.refresh(); }, everyMs); return () => clearInterval(id); }, [router, times, everyMs]);
  return null;
}
