"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useSaved } from "@/lib/saved";
import { useI18n } from "@/lib/i18n/client";
/** Four-point sparkle star with concave sides and rounded tips, one closed outline centred on 0,0. */
const SPARKLE = "M.968-9.201C2.662-3.825 3.825-2.662 9.201-.968Q12.45 0 9.201.968C3.825 2.662 2.662 3.825 .968 9.201Q0 12.45-.968 9.201C-2.662 3.825-3.825 2.662-9.201.968Q-12.45 0-9.201-.968C-3.825-2.662-2.662-3.825-.968-9.201Q0-12.45 .968-9.201Z";
/** Header link to the saved listings: one amber outlined star, on a pale disc while that page is open. A click gives it a soft quarter turn and glow. */
export default function SavedLink() {
  const { ids } = useSaved(); const { t } = useI18n(); const active = usePathname() === "/saved"; const [clicks, setClicks] = useState(0);
  const label = t("nav.savedStar");
  return (<Link href="/saved" onClick={() => setClicks((n) => n + 1)} title={label} aria-label={ids.length ? `${label} (${ids.length})` : label} aria-current={active ? "page" : undefined} className="star-link">
    {clicks > 0 && <span key={`glow${clicks}`} aria-hidden="true" className="star-glow" />}
    <span key={`star${clicks}`} className={`relative ${clicks ? "star-pop" : ""}`}><svg viewBox="-12 -12 24 24" width={26} height={26} fill="none" stroke="currentColor" strokeWidth={1.35} strokeLinejoin="round" aria-hidden="true"><path d={SPARKLE} /></svg></span>
    {ids.length > 0 && <span aria-hidden="true" className="absolute -top-0.5 left-6 min-w-4 rounded-full bg-amber px-1 text-center text-[10px] font-semibold leading-4 text-navy ring-1 ring-white">{ids.length}</span>}</Link>);
}
