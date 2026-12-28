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
  // Below xl: 3-column grid, logo centred, nav on its own row. From xl up: one row, switcher left, logo centred, the whole nav
  // (links, "new listing" and the account menu stay side by side, never wrapped) takes the remaining width on the right.
  return (<header className="sticky top-0 z-40 border-b border-line bg-white"><div className="mx-auto grid max-w-site grid-cols-[1fr_auto_1fr] items-center gap-x-2 gap-y-2 px-4 py-3 sm:gap-x-4 md:px-10 xl:grid-cols-[1fr_auto_1fr] xl:gap-x-10 max-md:py-2">
    <div className="justify-self-start"><LanguageSwitcher /></div>
    <LogoLink />
    <nav className="col-span-3 flex flex-wrap items-center justify-self-end gap-x-5 gap-y-1 text-sm font-medium xl:col-span-1 xl:col-start-3 xl:flex-nowrap xl:whitespace-nowrap max-md:gap-x-2 max-md:justify-self-stretch max-md:text-xs">
      <SavedLink />
      <div className="flex items-center gap-x-3 whitespace-nowrap max-md:ml-auto max-md:gap-x-2.5">
      <Link href="/new-listing" className="inline-flex items-center gap-1.5 rounded-lg bg-amber px-4 py-2.5 font-semibold text-navy transition hover:brightness-95 active:scale-[.97] max-md:gap-1 max-md:px-2.5 max-md:py-2.5 max-md:[&>svg]:h-3.5 max-md:[&>svg]:w-3.5"><Plus size={18} strokeWidth={2.5} aria-hidden="true" />{t("nav.submit")}</Link>
      {user ? <AccountMenu name={displayName} staff={role !== "user"} /> : <Link href="/login" className="nl py-2 max-md:py-2.5">{t("nav.login")}</Link>}
      </div>
    </nav></div></header>);
}
