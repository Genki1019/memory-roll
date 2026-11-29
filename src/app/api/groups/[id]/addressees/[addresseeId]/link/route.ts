import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { issueGiftLink, revokeGiftLink } from "@/lib/server/addressees";

type Ctx = { params: Promise<{ id: string; addresseeId: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const { id, addresseeId } = await params;
  const link = await issueGiftLink(user.id, id, addresseeId);
  return link ? NextResponse.json(link, { status: 201 }) : new NextResponse(null, { status: 404 });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const { id, addresseeId } = await params;
  return (await revokeGiftLink(user.id, id, addresseeId)) ? new NextResponse(null, { status: 204 }) : new NextResponse(null, { status: 404 });
}
