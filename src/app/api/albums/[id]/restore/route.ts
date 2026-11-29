import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { restoreAlbum } from "@/lib/server/album-storage";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const album = await restoreAlbum(user, (await params).id);
  return album ? NextResponse.json(album) : new NextResponse(null, { status: 404 });
}
