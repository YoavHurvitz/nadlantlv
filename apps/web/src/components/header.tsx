"use client";

/* eslint-disable @next/next/no-img-element -- header crop of logo A */

import { useLocale, useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";

/** Quiet shell for the existing map and upload routes. The marketing header is the landing. */
export function Header() {
  const t = useTranslations("Nav");
  const locale = useLocale();
  const pathname = usePathname();
  const other = locale === "he" ? "en" : "he";

  return (
    <header className="studio-header">
      <div className="studio-header-inner">
        <Link href="/" className="studio-logo">
          <img src="/landing/logo-header.svg" alt="משם לכאן" width={172} height={69} />
        </Link>
        <nav className="studio-nav">
          <Link href="/journey/map">{t("map")}</Link>
          <Link href="/upload">{t("upload")}</Link>
          <Link href="/journey">{t("journey")}</Link>
          <Link href={pathname} locale={other}>
            {t("switch")}
          </Link>
        </nav>
      </div>
    </header>
  );
}
