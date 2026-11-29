import type { Metadata } from "next";
import { JoinGroup } from "@/components/account/JoinGroup";

export const metadata: Metadata = { title: "とどいたアルバム", robots: { index: false }, referrer: "no-referrer" };

export default async function GiftPage({ params }: { params: Promise<{ token: string }> }) {
  return <JoinGroup token={(await params).token} kind="gift" />;
}
