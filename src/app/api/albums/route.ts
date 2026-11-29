import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { readAlbumForm } from "@/lib/server/album-form";
import { listAlbums, saveAlbum } from "@/lib/server/album-storage";

export async function GET(req: Request) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  return NextResponse.json(await listAlbums(user));
}

export async function POST(req: Request) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const body = await readAlbumForm(req);
  if (!body?.groupId) return NextResponse.json({ error: "invalid album" }, { status: 400 });
  const album = await saveAlbum(user, body.groupId, body.audience, body.draft, body.photos);
  return album ? NextResponse.json(album, { status: 201 }) : new NextResponse(null, { status: 403 });
}
