"use client";

import { useCallback, useEffect, useState } from "react";

import type { AlbumPhoto } from "./types";

type Patch = {
  caption?: string | null;
  placeName?: string | null;
  restoreChoice?: AlbumPhoto["restoreChoice"];
  motion?: AlbumPhoto["motion"];
};

export function useAlbum(initialFamilyId: string | null) {
  const [familyId, setFamilyId] = useState(initialFamilyId);
  const [photos, setPhotos] = useState<AlbumPhoto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loaded, setLoaded] = useState(initialFamilyId === null);
  const [provider, setProvider] = useState<string | null>(null);

  const refresh = useCallback(async (id: string) => {
    const response = await fetch(`/api/photos?familyId=${id}`);
    if (!response.ok) return;
    const body = (await response.json()) as { photos?: AlbumPhoto[] };
    setPhotos(body.photos ?? []);
    setLoaded(true);
  }, []);

  const waiting = photos.some(
    (photo) => photo.status === "queued" || photo.status === "processing",
  );

  useEffect(() => {
    if (!familyId) return;
    let stop = false;

    async function tick() {
      if (provider !== "fal" && provider !== "replicate" && provider !== "edge") {
        const response = await fetch("/api/photos/advance", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ familyId }),
        });
        const body = (await response.json().catch(() => null)) as { provider?: string } | null;
        if (body?.provider) setProvider(body.provider);
      }
      if (!stop && familyId) await refresh(familyId);
    }

    void tick();
    if (loaded && !waiting && provider !== null) return;
    const timer = setInterval(() => {
      void tick();
    }, 2000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [familyId, loaded, provider, refresh, waiting]);

  const rememberFamily = useCallback((id: string) => {
    setFamilyId(id);
    const url = new URL(window.location.href);
    if (url.searchParams.get("family") === id) return;
    url.searchParams.set("family", id);
    window.history.replaceState(null, "", url);
  }, []);

  const uploadFiles = useCallback(
    async (files: File[], colorize: boolean) => {
      setUploading(true);
      setError(null);
      let id = familyId;
      for (const file of files) {
        const form = new FormData();
        form.set("file", file);
        if (colorize) form.set("colorize", "true");
        if (id) form.set("familyId", id);
        const response = await fetch("/api/photos", { method: "POST", body: form });
        const body = (await response.json().catch(() => null)) as
          (AlbumPhoto & { error?: string }) | null;
        if (!response.ok || !body || !("id" in body)) {
          setError(body?.error ?? "upload");
          break;
        }
        id = body.familyId;
        rememberFamily(body.familyId);
      }
      if (id) await refresh(id);
      setUploading(false);
    },
    [familyId, refresh, rememberFamily],
  );

  const patchPhoto = useCallback(async (id: string, patch: Patch) => {
    const response = await fetch(`/api/photos/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!response.ok) {
      setError("save");
      return;
    }
    const photo = (await response.json()) as AlbumPhoto;
    setPhotos((current) => current.map((item) => (item.id === photo.id ? photo : item)));
  }, []);

  const retryRestore = useCallback(async (id: string) => {
    setError(null);
    const response = await fetch(`/api/photos/${id}/restore`, { method: "POST" });
    if (!response.ok) {
      setError("restore");
      return;
    }
    const photo = (await response.json()) as AlbumPhoto;
    setPhotos((current) => current.map((item) => (item.id === photo.id ? photo : item)));
  }, []);

  const requestAnimate = useCallback(async (id: string, retry: boolean) => {
    setError(null);
    const response = await fetch(`/api/photos/${id}/animate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ retry }),
    });
    if (!response.ok) {
      setError(response.status === 409 ? "attempts" : "animate");
      return;
    }
    const photo = (await response.json()) as AlbumPhoto;
    setPhotos((current) => current.map((item) => (item.id === photo.id ? photo : item)));
  }, []);

  const uploadAudio = useCallback(async (id: string, blob: Blob) => {
    const form = new FormData();
    const type = blob.type || "audio/webm";
    form.set("file", new File([blob], type.includes("mp4") ? "voice.m4a" : "voice.webm", { type }));
    const response = await fetch(`/api/photos/${id}/audio`, { method: "POST", body: form });
    if (!response.ok) {
      setError("audio");
      return;
    }
    const photo = (await response.json()) as AlbumPhoto;
    setPhotos((current) => current.map((item) => (item.id === photo.id ? photo : item)));
  }, []);

  return {
    familyId,
    photos,
    error,
    loaded,
    uploading,
    uploadFiles,
    patchPhoto,
    retryRestore,
    requestAnimate,
    uploadAudio,
    clearError: () => setError(null),
  };
}
