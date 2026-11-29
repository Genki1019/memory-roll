import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { readAlbumForm } from "@/lib/server/album-form";
import { deleteAlbum, getAlbum, updateAlbum } from "@/lib/server/album-storage";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const { id } = await params;
  const album = await getAlbum(user, id);
  return album ? NextResponse.json(album) : new NextResponse(null, { status: 404 });
}

export async function PUT(req: Request, { params }: Ctx) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const { id } = await params;
  const body = await readAlbumForm(req);
  if (!body) return NextResponse.json({ error: "invalid album" }, { status: 400 });
  const album = await updateAlbum(user, id, body.audience, body.draft, body.photos);
  return album ? NextResponse.json(album) : new NextResponse(null, { status: 404 });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const { id } = await params;
  return (await deleteAlbum(user, id)) ? new NextResponse(null, { status: 204 }) : new NextResponse(null, { status: 404 });
}
