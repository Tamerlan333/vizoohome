import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getI18n } from "@/lib/i18n/server";
import { getUser } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";
export async function generateMetadata() { const { t } = await getI18n(); return { title: `${t("auth.register")} | VizooHome`, robots: { index: false } }; }
export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  const { t } = await getI18n();
  return (<div className="mx-auto max-w-md px-4 py-10 md:py-16 max-md:py-6"><h1 className="text-3xl font-bold text-navy max-md:text-2xl">{t("auth.registerTitle")}</h1><p className="mb-6 mt-2 text-sm text-mute max-md:mb-4 max-md:mt-1">{t("auth.registerSub")}</p><AuthForm mode="register" next={next} /></div>);
}
