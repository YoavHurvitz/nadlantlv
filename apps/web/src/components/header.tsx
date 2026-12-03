"use client";

/* eslint-disable @next/next/no-img-element -- header crop of logo A */

import { useLocale, useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";

/** Quiet shell for the existing map and upload routes. The marketing header is the landing. */
export function Header() {
  const t = useTranslations("Nav");
  const locale = useLocale();
  const pathname = usePathname();
  const languages = [
    { code: "he" as const, label: "עברית" },
    { code: "en" as const, label: "English" },
    { code: "ru" as const, label: "Русский" },
  ];

  return (
    <header className="studio-header">
      <div className="studio-header-inner">
        <Link href="/" className="studio-logo">
          <img src="/landing/logo-header.svg" alt="משם לכאן" width={172} height={69} />
        </Link>
        <nav className="studio-nav">
          <Link className="studio-back" href="/#hero">
            לדוגמה
          </Link>
          <Link href="/journey/map">{t("map")}</Link>
          <Link href="/upload">{t("upload")}</Link>
          <Link href="/journey">{t("journey")}</Link>
          {languages.map((language) => (
            <Link
              key={language.code}
              href={pathname}
              locale={language.code}
              lang={language.code}
              hrefLang={language.code}
              aria-current={language.code === locale ? "page" : undefined}
            >
              {language.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
