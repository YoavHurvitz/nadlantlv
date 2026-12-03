"use client";

/* eslint-disable @next/next/no-img-element -- header crop of logo A; sized by landing CSS */

import { useEffect, useState } from "react";

import { Link } from "@/i18n/navigation";

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 8;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function close() {
    setOpen(false);
  }

  const headerClass = ["site-header", scrolled ? "is-scrolled" : "", open ? "is-open" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <header className={headerClass} id="top">
      <div className="header-inner">
        <a className="logo" href="#top">
          <img src="/landing/logo-header.svg" alt="משם לכאן" width={172} height={69} />
        </a>
        <div className="header-cluster">
          <button
            className="nav-toggle"
            type="button"
            aria-expanded={open}
            aria-controls="site-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "סגירה" : "תפריט"}
          </button>
          <nav
            className="site-nav"
            id="site-nav"
            aria-label="ניווט ראשי"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("a")) close();
            }}
          >
            <a href="#how">איך זה עובד</a>
            <a href="#example">דוגמה</a>
            <a href="#keepsake">המזכרת</a>
          </nav>
          <Link className="btn btn-primary btn-sm" href="/journey">
            בואו נתחיל
          </Link>
        </div>
      </div>
    </header>
  );
}
