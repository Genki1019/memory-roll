import { NextResponse } from "next/server";
import { readJson, requireAdmin } from "@/lib/server/api-guard";
import { addAdmin, listAdmins } from "@/lib/server/admin";

export async function POST(req: Request) {
  const { denied, user } = await requireAdmin(req);
  if (denied) return denied;
  const body = await readJson<{ email: unknown }>(req);
  if (!(await addAdmin(user, body?.email))) return NextResponse.json({ error: "invalid email" }, { status: 400 });
  return NextResponse.json(await listAdmins(), { status: 201 });
}
