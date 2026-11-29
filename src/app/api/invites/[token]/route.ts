import { NextResponse } from "next/server";
import { guardOrigin, requireUser } from "@/lib/server/api-guard";
import { findInvite, joinGroup } from "@/lib/server/groups";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const denied = guardOrigin(req);
  if (denied) return denied;
  const group = await findInvite((await params).token);
  return group ? NextResponse.json({ name: group.name }) : new NextResponse(null, { status: 404 });
}

export async function POST(req: Request, { params }: Ctx) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const group = await findInvite((await params).token);
  if (!group) return new NextResponse(null, { status: 404 });
  await joinGroup(user.id, group.id);
  return NextResponse.json({ id: group.id, name: group.name });
}
