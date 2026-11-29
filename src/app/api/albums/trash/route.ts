import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { listTrash } from "@/lib/server/album-storage";

export async function GET(req: Request) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  return NextResponse.json(await listTrash(user));
}
