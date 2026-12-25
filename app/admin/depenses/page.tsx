import type { Metadata } from "next";
import { DepensesView } from "@/components/admin/bureau/DepensesView";
import { chargerDepenses, resultatMensuel } from "@/lib/depenses";
import { prisma } from "@/lib/prisma";
import { estElectrique } from "@/lib/vehicule-electrique";

export const metadata: Metadata = { title: "Dépenses" };
export const dynamic = "force-dynamic";

export default async function DepensesPage() {
  const [depenses, resultat, vehicule] = await Promise.all([
    chargerDepenses({ date: { gte: new Date(Date.now() - 400 * 864e5) } }),
    resultatMensuel(3),
    prisma.vehicule.findFirst({ where: { actif: true }, orderBy: { createdAt: "asc" }, select: { energie: true } }),
  ]);
  return <DepensesView depenses={depenses} resultat={resultat} aVehicule={!!vehicule} electrique={estElectrique(vehicule?.energie)} />;
}
