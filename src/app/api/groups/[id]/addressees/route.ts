import { NextResponse } from "next/server";
import { readJson, requireUser } from "@/lib/server/api-guard";
import { cleanText } from "@/lib/server/text";
import { createAddressee, listAddressees } from "@/lib/server/addressees";
import { NAME_LIMIT } from "@/lib/limits";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const list = await listAddressees(user.id, (await params).id);
  return list ? NextResponse.json(list) : new NextResponse(null, { status: 404 });
}

export async function POST(req: Request, { params }: Ctx) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const body = await readJson<{ name: unknown }>(req);
  const name = cleanText(body?.name, NAME_LIMIT);
  if (!name) return NextResponse.json({ error: "invalid name" }, { status: 400 });
  const created = await createAddressee(user.id, (await params).id, name);
  return created ? NextResponse.json(created, { status: 201 }) : new NextResponse(null, { status: 404 });
}
