import { AlbumFlow } from "@/components/album/album-flow";
import { loadAlbumMarks } from "@/lib/album-marks";

export const dynamic = "force-dynamic";

export default async function RestorePage({
  searchParams,
}: {
  searchParams: Promise<{ family?: string }>;
}) {
  const { family } = await searchParams;
  const marks = await loadAlbumMarks();
  return <AlbumFlow step="restore" familyId={family ?? null} marks={marks} />;
}
