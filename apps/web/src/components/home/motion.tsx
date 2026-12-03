"use client";

import { useLayoutEffect } from "react";

/** One-shot reveals and draws. The processing crawl is the only loop, and only while it is on screen. */
export function HomeMotion() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const still = /[?&]still\b/.test(window.location.search);
    const reduce =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      still ||
      root.classList.contains("reduce-motion");
    if (reduce) root.classList.add("reduce-motion");

    const scope = document.querySelector(".home-v2");
    if (!scope) return;

    const reveals = [...scope.querySelectorAll<HTMLElement>(".mk-reveal")];
    const plays = [...scope.querySelectorAll<HTMLElement>("[data-play]")];
    const cleanups: Array<() => void> = [];

    if (reduce || !("IntersectionObserver" in window)) {
      reveals.forEach((el) => el.classList.add("is-in"));
      plays.forEach((el) => el.classList.add("is-play"));
    } else {
      const revealIO = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("is-in");
            revealIO.unobserve(entry.target);
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
      );
      reveals.forEach((el) => revealIO.observe(el));
      cleanups.push(() => revealIO.disconnect());

      const playIO = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("is-play");
            playIO.unobserve(entry.target);
          }
        },
        { threshold: 0.3 },
      );
      plays.forEach((el) => playIO.observe(el));
      cleanups.push(() => playIO.disconnect());
    }

    const art = scope.querySelector<HTMLElement>("#hero-art");
    const heroImg = art?.querySelector("img");
    const startHero = () => art?.classList.add("is-play");
    if (reduce) startHero();
    else if (heroImg?.complete) startHero();
    else {
      heroImg?.addEventListener("load", startHero, { once: true });
      cleanups.push(() => heroImg?.removeEventListener("load", startHero));
    }

    const crawl = scope.querySelector<HTMLElement>(".crawl");
    if (crawl && "IntersectionObserver" in window) {
      const crawlIO = new IntersectionObserver((entries) => {
        const on = entries.some((entry) => entry.isIntersecting) && !reduce;
        crawl.classList.toggle("is-on", on);
      });
      crawlIO.observe(crawl);
      cleanups.push(() => crawlIO.disconnect());
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);
  return null;
}
