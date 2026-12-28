import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
export async function generateMetadata() { const { t } = await getI18n(); return { title: `${t("pay.failed.title")} | VizooHome`, robots: { index: false } }; }
/** ePoint's error redirect. No parameters are documented, so nothing here is trusted: a failed or cancelled payment simply adds no credits. */
export default async function PaymentFailedPage() {
  const { t } = await getI18n();
  return (<div className="mx-auto max-w-md px-4 py-16 text-center max-md:py-8">
    <div aria-hidden="true" className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-soft text-3xl font-bold max-md:h-12 max-md:w-12 max-md:text-xl text-red-600">✕</div>
    <h1 className="mt-5 text-3xl font-bold text-navy max-md:mt-3 max-md:text-2xl">{t("pay.failed.title")}</h1><p className="mt-2 text-mute">{t("pay.failed.text")}</p>
    <div className="mt-8 flex justify-center gap-3 max-md:mt-5 max-md:gap-2"><Link href="/new-listing" className="rounded-lg bg-amber px-5 py-3 font-semibold text-navy max-md:px-4 max-md:py-2.5 max-md:text-sm">{t("pay.retry")}</Link><Link href="/" className="rounded-lg border border-line px-5 py-3 font-semibold text-ink max-md:px-4 max-md:py-2.5 max-md:text-sm">{t("pay.home")}</Link></div>
  </div>);
}
