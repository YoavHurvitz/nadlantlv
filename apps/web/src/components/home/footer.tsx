import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";

export async function HomeFooter() {
  const t = await getTranslations("HomeV2");
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-inner">
          <div>
            {/* Reversed wordmark for the navy footer. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/home/logo-reversed.svg" alt={t("brand")} width={180} height={133} />
            <p className="latin">{t("footerLatin")}</p>
            <p style={{ marginTop: 14, color: "#d9cfbb" }}>{t("footerTag")}</p>
          </div>
          <div>
            <h2>{t("footerProduct")}</h2>
            <ul>
              <li>
                <a href="#how">{t("navHow")}</a>
              </li>
              <li>
                <a href="#map">{t("navMap")}</a>
              </li>
              <li>
                <a href="#film">{t("navFilm")}</a>
              </li>
              <li>
                <a href="#keepsake">{t("navKeep")}</a>
              </li>
              <li>
                <a href="#plans">{t("navPlans")}</a>
              </li>
            </ul>
          </div>
          <div>
            <h2>{t("footerQuiet")}</h2>
            <ul>
              <li>
                <a href="#promise">{t("footerPromise")}</a>
              </li>
              <li>
                <a href="#faq">{t("navFaq")}</a>
              </li>
              <li>
                <Link href="/journey">{t("start")}</Link>
              </li>
              <li>
                <span>{t("footerPrivacy")}</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer-base">
          <span>{t("footerCopy")}</span>
          <span>
            <Link href="/" locale="he">
              {t("langHe")}
            </Link>
            {" · "}
            <Link href="/" locale="ru" lang="ru">
              {t("langRu")}
            </Link>
            {" · "}
            <Link href="/" locale="en" lang="en">
              {t("langEn")}
            </Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
