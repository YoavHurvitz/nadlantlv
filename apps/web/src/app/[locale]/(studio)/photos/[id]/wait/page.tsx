import { PhotoWait } from "@/components/photos/photo-wait";

export default async function WaitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PhotoWait id={id} />;
}
