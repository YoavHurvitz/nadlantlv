import { getTranslations } from "next-intl/server";

import { AlbumUpload } from "@/components/photos/album-upload";

export async function generateMetadata() {
  const t = await getTranslations("Photos");
  return { title: t("uploadTitle") };
}

export default function UploadPage() {
  return <AlbumUpload />;
}
