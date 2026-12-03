"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

const LINKS = [
  ["how", "navHow"],
  ["map", "navMap"],
  ["film", "navFilm"],
  ["keepsake", "navKeep"],
  ["plans", "navPlans"],
  ["faq", "navFaq"],
] as const;

export function HomeHeader() {
  const t = useTranslations("HomeV2");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const links = new Map(
      [...document.querySelectorAll<HTMLAnchorElement>(".home-v2 .site-nav a")].map((anchor) => [
        anchor.getAttribute("href")?.slice(1) ?? "",
        anchor,
      ]),
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const anchor = links.get(entry.target.id);
          if (!anchor || !entry.isIntersecting) continue;
          links.forEach((item) => item.classList.remove("is-current"));
          anchor.classList.add("is-current");
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    links.forEach((_, id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <header className="site-header" id="top">
      <div className="header-inner">
        <a className="logo" href="#top">
          {/* Header crop of the wordmark. Sized by the homepage CSS. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/landing/logo-header.svg" alt={t("brand")} width={172} height={69} />
        </a>
        <div className="header-cluster">
          <nav
            className={`site-nav${open ? " is-open" : ""}`}
            id="site-nav"
            aria-label={t("navLabel")}
          >
            {LINKS.map(([id, key]) => (
              <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>
                {t(key)}
              </a>
            ))}
          </nav>
          <button
            className="nav-toggle"
            type="button"
            aria-expanded={open}
            aria-controls="site-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? t("menuClose") : t("menu")}
          </button>
          <Link className="btn btn-primary btn-sm" href="/journey">
            {t("start")}
          </Link>
        </div>
      </div>
    </header>
  );
}
