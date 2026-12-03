import { PhotoRestore } from "@/components/photos/photo-restore";

export default async function RestorePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PhotoRestore id={id} />;
}
