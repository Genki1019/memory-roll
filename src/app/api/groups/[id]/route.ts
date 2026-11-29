import { NextResponse } from "next/server";
import { readJson, requireUser } from "@/lib/server/api-guard";
import { cleanText } from "@/lib/server/text";
import { deleteGroup, renameGroup } from "@/lib/server/groups";
import { GROUP_NAME_LIMIT } from "@/lib/limits";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const body = await readJson<{ name: unknown }>(req);
  const name = cleanText(body?.name, GROUP_NAME_LIMIT);
  if (!name) return NextResponse.json({ error: "invalid name" }, { status: 400 });
  return (await renameGroup(user.id, (await params).id, name)) ? NextResponse.json({ name }) : new NextResponse(null, { status: 403 });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  return (await deleteGroup(user.id, (await params).id)) ? new NextResponse(null, { status: 204 }) : new NextResponse(null, { status: 403 });
}
