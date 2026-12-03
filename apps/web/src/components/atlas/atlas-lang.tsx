"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { AtlasLang } from "@/lib/atlas-types";

export function AtlasLangNav({ locale, href }: { locale: AtlasLang; href: string }) {
  const t = useTranslations("Atlas");
  return (
    <nav className="atlas-lang" aria-label={t("language")}>
      {(["he", "ru", "en"] as const).map((code) => (
        <Link
          key={code}
          href={href}
          locale={code}
          hrefLang={code}
          lang={code}
          aria-current={locale === code ? "page" : undefined}
        >
          {code === "he" ? "עברית" : code === "ru" ? "Русский" : "English"}
        </Link>
      ))}
    </nav>
  );
}
