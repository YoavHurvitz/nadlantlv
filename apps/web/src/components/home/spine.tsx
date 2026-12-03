"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * One wine route along the page edge. A counter-translate reveal (transform only) draws it forward.
 * Monotonic: scrolling up never undoes it, and it never loops. Resize rebuilds the path.
 * Reduced motion and ?still show the whole route at once.
 */
export function HomeSpine() {
  const spineRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const spine = spineRef.current;
    const inner = innerRef.current;
    const labelsBox = labelsRef.current;
    const svg = spine?.querySelector("svg");
    if (!spine || !inner || !labelsBox || !svg) return;

    const root = document.documentElement;
    const reduce =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      /[?&]still\b/.test(window.location.search) ||
      root.classList.contains("reduce-motion");
    if (reduce) root.classList.add("reduce-motion");

    let height = 1;
    let maxP = reduce ? 1 : 0;
    let labels: { el: HTMLElement; y: number }[] = [];
    let frame = 0;

    const apply = () => {
      const off = (1 - maxP) * height;
      spine.style.transform = `translate3d(0, ${-off}px, 0)`;
      inner.style.transform = `translate3d(0, ${off}px, 0)`;
      const head = maxP * height;
      for (const label of labels) {
        if (label.y <= head + 4) label.el.classList.add("is-in");
      }
    };

    const build = () => {
      const host = spine.offsetParent instanceof HTMLElement ? spine.offsetParent : spine;
      const origin = host.getBoundingClientRect().top + window.scrollY;
      const yOf = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY - origin;
      const sections = [
        ...document.querySelectorAll<HTMLElement>(".home-v2 section[data-station]"),
      ].filter((section) => section.id !== "hero");
      if (sections.length === 0) return;
      const points = sections.map((section) => ({
        y:
          yOf(section) +
          (section.id === "hero" ? section.offsetHeight - 40 : section.id === "start" ? 30 : 118),
        n: section.dataset.n ?? "",
        name: section.dataset.station ?? "",
      }));
      height = points[points.length - 1]!.y + 30;
      const width = spine.offsetWidth || 56;
      const cx = width / 2;
      const amp = Math.min(12, width / 3.2);
      spine.style.height = `${height}px`;
      labelsBox.style.height = `${height}px`;
      svg.setAttribute("width", String(width));
      svg.setAttribute("height", String(height));
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      let d = `M${cx} ${points[0]!.y}`;
      for (let i = 1; i < points.length; i++) {
        const y0 = points[i - 1]!.y;
        const y1 = points[i]!.y;
        const dy = y1 - y0;
        const side = i % 2 ? 1 : -1;
        d += ` C ${cx + amp * side} ${y0 + dy * 0.38}, ${cx - amp * side} ${y1 - dy * 0.38}, ${cx} ${y1}`;
      }
      const stroke = width < 40 ? 1.8 : 2.4;
      const gap = width < 40 ? 7 : 9;
      svg.replaceChildren();
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "var(--mk-wine)");
      path.setAttribute("stroke-width", String(stroke));
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-dasharray", `1.2 ${gap}`);
      svg.append(path);
      points.forEach((point, index) => {
        const dot = (r: number, fill: string, strokeWidth?: number) => {
          const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
          circle.setAttribute("cx", String(cx));
          circle.setAttribute("cy", String(point.y));
          circle.setAttribute("r", String(r));
          circle.setAttribute("fill", fill);
          if (strokeWidth) {
            circle.setAttribute("stroke", "var(--mk-wine)");
            circle.setAttribute("stroke-width", String(strokeWidth));
          }
          svg.append(circle);
        };
        if (index === 0) dot(width < 40 ? 4.5 : 6, "var(--mk-wine)");
        else if (index === points.length - 1) {
          dot(width < 40 ? 6 : 9, "var(--mk-paper)", 2);
          dot(3, "var(--mk-wine)");
        } else dot(width < 40 ? 3.5 : 5, "var(--mk-paper)", 1.8);
      });
      labelsBox.replaceChildren();
      labels = points.map((point) => {
        const el = document.createElement("div");
        el.className = "spine-label";
        el.style.top = `${point.y - 16}px`;
        const mark = document.createElement("b");
        mark.textContent = point.n;
        el.append(mark, document.createTextNode(point.name));
        labelsBox.append(el);
        return { el, y: point.y };
      });
      if (reduce) maxP = 1;
      apply();
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const head = window.scrollY + window.innerHeight * 0.62;
        const next = Math.min(1, Math.max(0, head / height));
        if (next > maxP) {
          maxP = next;
          apply();
        }
      });
    };

    let resizeTimer = 0;
    const rebuild = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        build();
        onScroll();
      }, 120);
    };

    build();
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", rebuild);
    const main = document.querySelector(".home-v2 main");
    const observer = main && "ResizeObserver" in window ? new ResizeObserver(rebuild) : null;
    if (main && observer) observer.observe(main);
    const fonts = document.fonts?.ready.then(rebuild);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", rebuild);
      window.clearTimeout(resizeTimer);
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      void fonts;
    };
  }, []);

  return (
    <>
      <div className="spine" id="spine" ref={spineRef} aria-hidden="true">
        <div className="spine-inner" ref={innerRef}>
          <svg />
        </div>
      </div>
      <div className="spine-labels" ref={labelsRef} aria-hidden="true" />
    </>
  );
}
