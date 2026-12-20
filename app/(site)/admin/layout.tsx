import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { requireRole } from "@/lib/staff";
export const metadata = { title: "Admin | VizooHome", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n(); const { role } = await requireRole("staff");
  const tab = "rounded-full bg-soft px-4 py-2 text-sm font-medium text-ink hover:bg-line";
  return (<div className="mx-auto max-w-5xl px-4 py-10 md:px-10">
    <div className="flex flex-wrap items-center gap-2"><h1 className="mr-4 text-3xl font-bold text-navy">{t("adm.title")}</h1>
      <Link href="/admin" className={tab}>{t("adm.queue")}</Link>{role === "admin" && <Link href="/admin/users" className={tab}>{t("adm.users")}</Link>}</div>
    {children}</div>);
}
