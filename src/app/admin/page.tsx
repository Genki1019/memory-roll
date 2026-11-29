import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminOverviewView } from "@/components/admin/AdminOverviewView";
import { isAdmin, loadAdminOverview } from "@/lib/server/admin";
import { currentUser } from "@/lib/server/auth";

export const metadata: Metadata = { title: "管理", robots: { index: false } };

export default async function AdminPage() {
  const user = await currentUser();
  if (!user || !(await isAdmin(user))) notFound();
  return <AdminOverviewView overview={await loadAdminOverview()} me={user.email.toLowerCase()} />;
}
