import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminMobileTabs } from "@/components/admin/AdminNav";
import { AdminTopBar } from "@/components/admin/AdminTopBar";

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/connexion?callbackUrl=/admin");
  }

  return (
    <div className="min-h-svh">
      <AdminTopBar name={session.user.name ?? "Admin"} email={session.user.email ?? ""} />
      <main id="contenu" className="site-wrap pb-24 pt-6 md:pb-10">
        {children}
      </main>
      <AdminMobileTabs />
    </div>
  );
}
