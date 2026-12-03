"use client";

import { useRouter } from "@/i18n/navigation";
import { TreeUpload } from "@/components/research/tree-upload";

/** The existing GEDCOM screen, skippable. Confirming does not block the summary. */
export function DeepenTree({ familyId }: { familyId?: string }) {
  const router = useRouter();
  return (
    <TreeUpload
      embedded
      familyId={familyId}
      given="המשפחה"
      surname=""
      onSkip={() => router.push(familyId ? `/checkout?family=${familyId}` : "/checkout")}
      onConfirmed={() => router.push(familyId ? `/checkout?family=${familyId}` : "/checkout")}
    />
  );
}
