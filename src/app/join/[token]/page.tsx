import type { Metadata } from "next";
import { JoinGroup } from "@/components/account/JoinGroup";

export const metadata: Metadata = { title: "グループに参加", robots: { index: false }, referrer: "no-referrer" };

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  return <JoinGroup token={(await params).token} />;
}
