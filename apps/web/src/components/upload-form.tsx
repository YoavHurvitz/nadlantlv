"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

type PhotoStatus = "uploaded" | "queued" | "processing" | "ready" | "failed";

type Photo = {
  id: string;
  originalUrl: string;
  animatedUrl: string | null;
  status: PhotoStatus;
  error: string | null;
};

function isVideo(url: string): boolean {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url);
}

export function UploadForm() {
  const t = useTranslations("Upload");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!photo || photo.status === "ready" || photo.status === "failed") return;
    const photoId = photo.id;
    const timer = setInterval(() => {
      void (async () => {
        const response = await fetch(`/api/photos/${photoId}`);
        if (!response.ok) return;
        setPhoto((await response.json()) as Photo);
      })();
    }, 2000);
    return () => clearInterval(timer);
  }, [photo]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const response = await fetch("/api/photos", {
      method: "POST",
      body: new FormData(event.currentTarget),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | Photo | null;
    setPending(false);
    if (!response.ok || !body || !("id" in body)) {
      setError(body && "error" in body && body.error ? body.error : t("error"));
      return;
    }
    setPhoto(body);
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block text-sm">
          <span className="mb-1 block">{t("file")}</span>
          <input
            required
            type="file"
            name="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="block w-full text-sm"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="colorize" value="true" />
          {t("colorize")}
        </label>
        <Button type="submit" disabled={pending}>
          {pending ? t("working") : t("submit")}
        </Button>
      </form>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      {photo ? (
        <section className="space-y-3">
          <p className="text-sm">
            {t("status")}: {t(`statuses.${photo.status}`)}
          </p>
          {photo.error ? <p className="text-sm text-red-700">{photo.error}</p> : null}
          {photo.animatedUrl && photo.status === "ready" ? (
            isVideo(photo.animatedUrl) ? (
              <video src={photo.animatedUrl} controls className="w-full rounded-md" />
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-stone-600">{t("preview")}</p>
                <div className="overflow-hidden rounded-md">
                  {/* User media can be a local API path or a Supabase URL. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.animatedUrl}
                    alt={t("clip")}
                    className="fj-kenburns max-h-80 w-full object-cover"
                  />
                </div>
              </div>
            )
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.originalUrl} alt={t("file")} className="w-full rounded-md" />
          )}
        </section>
      ) : null}
    </div>
  );
}
