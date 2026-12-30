import Link from "next/link";
import { Plus } from "lucide-react";
import AccountMenu from "./AccountMenu";
import LanguageSwitcher from "./LanguageSwitcher";
import LogoLink from "./LogoLink";
import SavedLink from "./SavedLink";
import { getI18n } from "@/lib/i18n/server";
import { getRole } from "@/lib/staff";
import { getUser } from "@/lib/supabase/server";
export default async function SiteHeader() {
  const { t } = await getI18n(); const user = await getUser(); const role = user ? await getRole(user.id) : "user";
  const displayName = ((user?.user_metadata?.full_name as string | undefined)?.trim() || user?.email?.split("@")[0] || user?.phone || t("nav.profile")).slice(0, 40);
  // From md up: one row across the full header, logo at the left edge, language at the right edge. Below md the nav box dissolves
  // (max-md:contents) into two rows: logo, star and language on top, "new listing" and the account underneath.
  return (<header className="sticky top-0 z-40 border-b border-line bg-white"><div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 gap-y-1 px-4 py-3 md:px-10 max-md:gap-x-1 max-md:py-1.5">
    <LogoLink />
    <nav className="flex items-center gap-x-4 whitespace-nowrap text-sm font-medium max-md:contents">
      <SavedLink />
      <div className="flex items-center gap-x-3 max-md:col-span-3 max-md:row-start-2 max-md:justify-between max-md:text-xs max-md:font-medium">
      <Link href="/new-listing" className="inline-flex items-center gap-1.5 rounded-lg bg-amber px-3 py-2 font-semibold text-navy transition hover:brightness-95 active:scale-[.97] max-md:gap-1 max-md:px-2 max-md:py-2 max-md:[&>svg]:h-3.5 max-md:[&>svg]:w-3.5"><Plus size={18} strokeWidth={2.5} aria-hidden="true" />{t("nav.submit")}</Link>
      {user ? <AccountMenu name={displayName} staff={role !== "user"} /> : <Link href="/login" className="nl py-2 max-md:py-2.5">{t("nav.login")}</Link>}
      </div>
    </nav>
    <LanguageSwitcher /></div></header>);
}
