import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { readPhoto } from "@/lib/server/album-storage";

export async function GET(req: Request, { params }: { params: Promise<{ id: string; file: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const { id, file } = await params;
  const photo = await readPhoto(user, id, file);
  if (!photo) return new NextResponse(null, { status: 404 });
  return new NextResponse(photo.body, {
    headers: { "Content-Type": photo.type, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
