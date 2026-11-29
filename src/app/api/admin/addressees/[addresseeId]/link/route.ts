import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/api-guard";
import { issueGiftLink, revokeGiftLink } from "@/lib/server/addressees";

type Ctx = { params: Promise<{ addresseeId: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { denied } = await requireAdmin(req);
  if (denied) return denied;
  const link = await issueGiftLink((await params).addresseeId);
  return link ? NextResponse.json(link, { status: 201 }) : new NextResponse(null, { status: 404 });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { denied } = await requireAdmin(req);
  if (denied) return denied;
  return (await revokeGiftLink((await params).addresseeId)) ? new NextResponse(null, { status: 204 }) : new NextResponse(null, { status: 404 });
}
