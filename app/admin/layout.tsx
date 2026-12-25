import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Sidebar } from "@/components/admin/bureau/Sidebar";
import { ElectriqueProvider, TarifsProvider } from "@/components/providers/TarifsProvider";
import { prisma } from "@/lib/prisma";
import { chargerReglages } from "@/lib/reglages";

export const metadata: Metadata = {
  title: "Le bureau",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/connexion?callbackUrl=/admin");
  }

  const [demandes, devisAConvertir, aFacturer, documentsAEcheance, { tarifs, electrique }] = await Promise.all([
    prisma.reservation.count({ where: { statut: "EN_ATTENTE" } }).catch(() => 0),
    prisma.devis.count({ where: { statut: "ACCEPTE", reservationId: null } }).catch(() => 0),
    prisma.reservation.count({ where: { statut: "TERMINEE", factureId: null, montantEstime: { not: null } } }).catch(() => 0),
    // documents expirés ou à renouveler sous 30 jours
    prisma.documentPro.count({ where: { echeance: { lt: new Date(Date.now() + 30 * 864e5) } } }).catch(() => 0),
    chargerReglages(),
  ]);

  return (
    <div className="bureau">
      <Sidebar name={session.user.name ?? session.user.email ?? "Admin"} demandes={demandes} devisAConvertir={devisAConvertir} aFacturer={aFacturer} documentsAEcheance={documentsAEcheance} />
      <main id="contenu" className="b-main">
        <TarifsProvider tarifs={tarifs}>
          <ElectriqueProvider electrique={electrique}>{children}</ElectriqueProvider>
        </TarifsProvider>
      </main>
    </div>
  );
}
