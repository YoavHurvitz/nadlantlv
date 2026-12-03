"use client";

import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function read(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia(QUERY).matches || document.documentElement.classList.contains("reduce-motion")
  );
}

/** True when the OS asks for reduced motion OR <html class="reduce-motion"> is set (the «בלי תנועה» toggle).
 *  Reduced motion = jump to the end state: no dashoffset, no rise, no lid, no processing loop. */
export function useReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const update = () => setReduce(read());
    update();
    media.addEventListener("change", update);
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      media.removeEventListener("change", update);
      observer.disconnect();
    };
  }, []);
  return reduce;
}
