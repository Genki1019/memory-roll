import { EditAlbumGate } from "@/components/flow/gates";

export default async function EditAlbumLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditAlbumGate id={id}>{children}</EditAlbumGate>;
}
