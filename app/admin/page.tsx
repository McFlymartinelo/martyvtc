import type { Metadata } from "next";
import { auth } from "@/auth";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { getAdminDashboard } from "@/lib/admin-dashboard";

export const metadata: Metadata = { title: "Tableau de bord" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [session, data] = await Promise.all([auth(), getAdminDashboard()]);
  const prenom = session?.user?.name?.split(" ")[0] ?? "Admin";

  return <AdminDashboard data={data} prenom={prenom} />;
}
