import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { listTrashedGroups } from "@/lib/server/groups";

export async function GET(req: Request) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  return NextResponse.json(await listTrashedGroups(user.id));
}
