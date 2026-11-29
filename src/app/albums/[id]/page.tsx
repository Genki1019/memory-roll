import { AlbumView } from "@/components/flow/gates";

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main>
      <AlbumView id={id} />
    </main>
  );
}
