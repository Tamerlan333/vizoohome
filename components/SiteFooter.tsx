import Image from "next/image";
import Link from "next/link";
import { Instagram, Mail, Phone } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { siteConfig } from "@/lib/config";
export default async function SiteFooter() {
  const { t } = await getI18n();
  const contacts = [{ label: t("foot.phone"), text: siteConfig.phone, href: siteConfig.phoneHref, Icon: Phone }, { label: "E-mail", text: siteConfig.email, href: `mailto:${siteConfig.email}`, Icon: Mail }];
  return (<footer className="mt-20 bg-navy text-white max-md:mt-10">
    {/* logo.jpeg is navy and orange on white. For the navy footer this filter makes white transparent and navy white; orange stays. */}
    <svg aria-hidden="true" width="0" height="0" className="absolute"><filter id="logo-on-navy" colorInterpolationFilters="sRGB">
      <feColorMatrix values="0 0 0 0 1  -.46 0 .46 0 1  -1 0 1 0 1  0 0 -1.35 0 1.2" /></filter></svg>
    <div className="mx-auto flex max-w-site items-center justify-between gap-x-10 gap-y-7 px-4 py-12 md:px-10 max-md:flex-col max-md:py-9 max-md:text-center">
      <div>
        {/* The same 131x40 window onto the artwork as in the header (see LogoLink), at full size. */}
        <Link href="/" className="relative block h-10 w-[131px] overflow-hidden max-md:mx-auto"><Image src="/logo.jpeg" alt="VizooHome" width={160} height={90} className="absolute left-[-14px] top-[-25.5px] max-w-none [filter:url(#logo-on-navy)]" /></Link>
      </div>
      <address className="flex items-center gap-x-8 not-italic lg:gap-x-12 max-md:flex-col max-md:gap-y-4">
        {contacts.map(({ label, text, href, Icon }) => <a key={href} href={href} className="group block py-1">
          <span className="flex items-center gap-1.5 text-xs text-slate-400 max-md:justify-center"><Icon size={14} className="text-amber" aria-hidden="true" />{label}</span>
          <span className="mt-1 inline-block whitespace-nowrap bg-[linear-gradient(#FF9D23,#FF9D23)] bg-[length:0%_2px] bg-[position:0_100%] bg-no-repeat pb-1 font-medium transition-[background-size,color] duration-300 ease-out group-hover:bg-[length:100%_2px] group-hover:text-amber group-focus-visible:bg-[length:100%_2px]">{text}</span></a>)}
        <a href={siteConfig.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="VizooHome Instagram" title="VizooHome Instagram" className="group grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/20 transition duration-300 ease-out hover:-translate-y-0.5 hover:border-amber hover:bg-amber hover:text-navy hover:shadow-[0_8px_24px_-8px_#FF9D23] active:translate-y-0 active:scale-95">
          <Instagram size={22} strokeWidth={1.8} aria-hidden="true" className="transition-transform duration-300 ease-out group-hover:scale-110" /></a>
      </address>
    </div>
    <p className="border-t border-white/10 py-4 text-center text-xs text-slate-400">© {new Date().getFullYear()} VizooHome</p></footer>);
}
