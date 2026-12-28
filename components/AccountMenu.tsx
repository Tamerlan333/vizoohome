"use client";
import { ChevronDown, ListChecks, LogOut, Shield, User } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { signOut } from "@/app/(site)/profile/actions";
import { useI18n } from "@/lib/i18n/client";
/** Header account dropdown: shows the user's name; opens "My account", "My listings" and "Log out". */
export default function AccountMenu({ name, staff = false }: { name: string; staff?: boolean }) {
  const { t } = useI18n(); const [open, setOpen] = useState(false); const root = useRef<HTMLDivElement>(null); const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent | TouchEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); root.current?.querySelector("button")?.focus(); } };
    document.addEventListener("mousedown", away); document.addEventListener("touchstart", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("touchstart", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const item = "flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-ink transition hover:bg-soft";
  return (<div ref={root} className="relative">
    <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="flex items-center gap-1.5 rounded-lg px-2 py-2 font-medium text-navy transition hover:bg-soft max-md:gap-1 max-md:px-1 max-md:py-2.5 max-md:[&>svg]:h-4 max-md:[&>svg]:w-4">
      <User size={18} aria-hidden="true" /><span className="max-w-[140px] truncate max-md:max-w-[13vw]">{name}</span><ChevronDown size={16} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} /></button>
    {open && <div id={id} role="menu" className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-lg">
      <Link role="menuitem" href="/profile" onClick={() => setOpen(false)} className={item}><User size={16} aria-hidden="true" />{t("nav.account")}</Link>
      <Link role="menuitem" href="/my-listings" onClick={() => setOpen(false)} className={item}><ListChecks size={16} aria-hidden="true" />{t("nav.myListings")}</Link>
      {staff && <Link role="menuitem" href="/admin" onClick={() => setOpen(false)} className={item}><Shield size={16} aria-hidden="true" />{t("nav.admin")}</Link>}
      <form action={signOut} className="border-t border-line"><button role="menuitem" className={`${item} text-red-700`}><LogOut size={16} aria-hidden="true" />{t("auth.logout")}</button></form>
    </div>}
  </div>);
}
