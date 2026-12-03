"use client";

import { useEffect, useState } from "react";

import type { FamilyView } from "@/lib/family-types";

export function useFamilyResearch(initial: FamilyView, linkToken: string | null) {
  const [view, setView] = useState(initial);

  useEffect(() => {
    const researching = view.status === "queued" || view.status === "running";
    if (!researching || view.progress.total === 0) return;
    let stop = false;
    async function loop() {
      while (!stop) {
        const query = linkToken ? `?t=${encodeURIComponent(linkToken)}` : "";
        const response = await fetch(`/api/journey/${view.familyId}${query}`, {
          cache: "no-store",
        });
        if (!response.ok || stop) return;
        const next = (await response.json()) as FamilyView;
        if (stop) return;
        setView(next);
        if (next.status === "succeeded" || next.status === "failed" || next.progress.total === 0) {
          return;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 1200));
      }
    }
    void loop();
    return () => {
      stop = true;
    };
  }, [linkToken, view.familyId, view.progress.total, view.status]);

  return [view, setView] as const;
}
