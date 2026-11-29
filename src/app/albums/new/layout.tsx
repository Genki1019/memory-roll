import { NewAlbumGate } from "@/components/flow/gates";

export default function NewAlbumLayout({ children }: { children: React.ReactNode }) {
  return <NewAlbumGate>{children}</NewAlbumGate>;
}
