import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { listGroups } from "@/lib/server/groups";

export async function GET(req: Request) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  return NextResponse.json({ user, groups: await listGroups(user.id) });
}
