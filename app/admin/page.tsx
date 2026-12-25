import type { Metadata } from "next";
import { auth } from "@/auth";
import { DashboardView } from "@/components/admin/bureau/DashboardView";
import { getBureauDashboard } from "@/lib/admin-dashboard";

export const metadata: Metadata = { title: "Tableau de bord" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [session, data] = await Promise.all([auth(), getBureauDashboard()]);
  const prenom = session?.user?.name?.split(" ")[0] ?? "Marty";
  return <DashboardView data={data} prenom={prenom} />;
}
