"use client";

import { useEffect, useState } from "react";

import type { PhotoView } from "@/lib/photo-view";

export function usePhoto(id: string): { photo: PhotoView | null; missing: boolean } {
  const [photo, setPhoto] = useState<PhotoView | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let stop = false;
    async function tick() {
      const response = await fetch(`/api/photos/${id}`);
      if (stop) return;
      if (!response.ok) {
        setMissing(true);
        return;
      }
      setPhoto((await response.json()) as PhotoView);
    }
    void tick();
    const timer = setInterval(() => void tick(), 2000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [id]);

  return { photo, missing };
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () =>
      setReduced(query.matches || document.documentElement.classList.contains("reduce-motion"));
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  return reduced;
}
