import type { Metadata } from "next";
import { DepensesView } from "@/components/admin/bureau/DepensesView";
import { chargerDepenses, resultatMensuel } from "@/lib/depenses";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Dépenses" };
export const dynamic = "force-dynamic";

export default async function DepensesPage() {
  const [depenses, resultat, vehicules] = await Promise.all([
    chargerDepenses({ date: { gte: new Date(Date.now() - 400 * 864e5) } }),
    resultatMensuel(3),
    prisma.vehicule.count({ where: { actif: true } }),
  ]);
  return <DepensesView depenses={depenses} resultat={resultat} aVehicule={vehicules > 0} />;
}
