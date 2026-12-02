"use client";

import { useLocale, useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";

export function Header() {
  const t = useTranslations("Nav");
  const locale = useLocale();
  const pathname = usePathname();
  const other = locale === "he" ? "en" : "he";

  return (
    <header className="border-b border-stone-200">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="font-semibold">
          {t("brand")}
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/">{t("home")}</Link>
          <Link href="/map">{t("map")}</Link>
          <Link href="/upload">{t("upload")}</Link>
          <Link href={pathname} locale={other}>
            {t("switch")}
          </Link>
        </nav>
      </div>
    </header>
  );
}
