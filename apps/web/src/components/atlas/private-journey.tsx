"use client";

/* eslint-disable @next/next/no-img-element -- brand empty state */

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { AtlasLang } from "@/lib/atlas-types";

export function PrivateJourney({ locale }: { locale: AtlasLang }) {
  const t = useTranslations("Report");
  return (
    <div className="atlas" lang={locale} dir={locale === "he" ? "rtl" : "ltr"}>
      <aside className="atlas-sheet">
        <h1 className="atlas-title">{t("privateTitle")}</h1>
        <p className="atlas-body">{t("privateBody")}</p>
        <img className="atlas-empty" src="/brand/states/empty.svg" alt="" />
        <Link href="/journey" className="btn btn-primary">
          {t("backStart")}
        </Link>
      </aside>
    </div>
  );
}
