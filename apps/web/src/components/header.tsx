"use client";

/* eslint-disable @next/next/no-img-element -- header crop of logo A */

import { Link } from "@/i18n/navigation";

/**
 * Funnel pages use the same quiet bar as the homepage: logo and a way back
 * to the example. English and Russian are not linked until those pages exist.
 */
export function Header() {
  return (
    <header className="studio-header">
      <div className="studio-header-inner">
        <Link href="/" className="studio-logo">
          <img src="/landing/logo-header.svg" alt="משם לכאן" width={172} height={69} />
        </Link>
        <nav className="studio-nav" aria-label="ניווט">
          <Link className="studio-back" href="/#hero">
            לדוגמה
          </Link>
        </nav>
      </div>
    </header>
  );
}
