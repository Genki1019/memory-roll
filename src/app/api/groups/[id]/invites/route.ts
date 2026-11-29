import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { createInvite, listInvites } from "@/lib/server/groups";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const { id } = await params;
  const invite = await createInvite(user.id, id);
  return invite ? NextResponse.json(invite, { status: 201 }) : new NextResponse(null, { status: 404 });
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const invites = await listInvites(user.id, (await params).id);
  return invites ? NextResponse.json(invites) : new NextResponse(null, { status: 404 });
}
