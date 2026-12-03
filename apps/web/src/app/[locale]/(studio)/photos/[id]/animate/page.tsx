import { PhotoAnimate } from "@/components/photos/photo-animate";

export default async function AnimatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PhotoAnimate id={id} />;
}
