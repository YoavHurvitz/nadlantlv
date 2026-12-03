"use client";

/* eslint-disable @next/next/no-img-element -- kit SVGs are not next/image assets */

import { useEffect } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { RESTORE_WAIT_LINE } from "@/lib/photo-copy";

import { usePhoto } from "./use-photo";

import "@/styles/photos.css";

export function PhotoWait({ id }: { id: string }) {
  const t = useTranslations("Photos");
  const router = useRouter();
  const { photo, missing } = usePhoto(id);

  useEffect(() => {
    if (photo?.restoredUrl) router.replace(`/photos/${id}/restore`);
  }, [id, photo?.restoredUrl, router]);

  return (
    <section className="photo-stage">
      <h1>{t("waitTitle")}</h1>
      {missing || photo?.status === "failed" ? (
        <div className="photo-error">
          <img className="photo-mark" src="/brand/states/error.svg" alt="" />
          <p>{photo?.error || t("error")}</p>
        </div>
      ) : (
        <>
          <img className="photo-mark" src="/brand/states/processing.svg" alt="" />
          <svg className="photo-crawl" viewBox="0 0 80 6" aria-hidden="true">
            <path
              className="mk-process-route"
              d="M1 3 H79"
              stroke="var(--mk-wine)"
              strokeWidth="2"
              fill="none"
            />
          </svg>
          <p className="photo-wait-line">{RESTORE_WAIT_LINE}</p>
        </>
      )}
    </section>
  );
}
