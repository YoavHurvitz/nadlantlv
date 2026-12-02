import { getTranslations } from "next-intl/server";

import { UploadForm } from "@/components/upload-form";

export default async function UploadPage() {
  const t = await getTranslations("Upload");

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p className="text-sm leading-6 text-stone-600">{t("help")}</p>
      <UploadForm />
    </section>
  );
}
