import { NextResponse } from "next/server";
import { readJson, requireUser } from "@/lib/server/api-guard";
import { addAdmin, isAdmin, listAdmins } from "@/lib/server/admin";

export async function POST(req: Request) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  if (!(await isAdmin(user))) return new NextResponse(null, { status: 404 });
  const body = await readJson<{ email: unknown }>(req);
  if (!(await addAdmin(user, body?.email))) return NextResponse.json({ error: "invalid email" }, { status: 400 });
  return NextResponse.json(await listAdmins(), { status: 201 });
}
