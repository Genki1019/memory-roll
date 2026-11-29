import { NextResponse } from "next/server";
import { readJson, requireUser } from "@/lib/server/api-guard";
import { cleanText } from "@/lib/server/text";
import { createGroup } from "@/lib/server/groups";
import { GROUP_NAME_LIMIT } from "@/lib/limits";

export async function POST(req: Request) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const body = await readJson<{ name: unknown }>(req);
  const name = cleanText(body?.name, GROUP_NAME_LIMIT);
  if (!name) return NextResponse.json({ error: "invalid name" }, { status: 400 });
  return NextResponse.json(await createGroup(user.id, name), { status: 201 });
}
