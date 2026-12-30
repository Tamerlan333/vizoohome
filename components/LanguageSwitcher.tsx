"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLanguage } from "@/lib/i18n/actions";
import { useI18n } from "@/lib/i18n/client";
import { LANGS, LANG_NAMES, type Lang } from "@/lib/i18n/dict";
/** Shows the current language only; every click moves the whole site to the next one: AZ, RU, EN, then AZ again.
 *  The label changes at once (`picked`) while the server renders the page in that language, so fast clicks keep the order. */
export default function LanguageSwitcher() {
  const { lang, t } = useI18n(); const router = useRouter(); const [pending, start] = useTransition();
  const [picked, setPicked] = useState<Lang | null>(null); const [swap, setSwap] = useState<{ n: number; old: Lang } | null>(null);
  const shown = picked ?? lang, next = LANGS[(LANGS.indexOf(shown) + 1) % LANGS.length];
  useEffect(() => { if (!pending && picked === lang) setPicked(null); }, [pending, picked, lang]);
  const change = () => {
    setSwap((s) => ({ n: (s?.n ?? 0) + 1, old: shown })); setPicked(next);
    start(async () => { try { await setLanguage(next); router.refresh(); } catch { setPicked(null); } });
  };
  const label = t("nav.lang", { code: shown.toUpperCase(), next: LANG_NAMES[next] });
  // Both labels share one grid cell of a fixed-size button, so nothing around them moves.
  return (<button type="button" onClick={change} aria-label={label} title={label} className="lang-btn">
    {swap && <span key={`out${swap.n}`} aria-hidden="true" className="lang-out">{swap.old.toUpperCase()}</span>}
    <span key={`in${swap?.n ?? 0}`} className={swap ? "lang-in" : ""}>{shown.toUpperCase()}</span></button>);
}
