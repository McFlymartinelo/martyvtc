import type { Metadata } from "next";
import { FacturesView } from "@/components/admin/bureau/FacturesView";
import { chargerFactures, coursesAFacturer } from "@/lib/factures";
import { prisma } from "@/lib/prisma";
import { chargerReglages } from "@/lib/reglages";

export const metadata: Metadata = { title: "Factures" };
export const dynamic = "force-dynamic";

export default async function FacturesPage({ searchParams }: { searchParams: { facturer?: string } }) {
  const [factures, aFacturer, reglages] = await Promise.all([chargerFactures(), coursesAFacturer(), chargerReglages()]);
  const clientIds = Array.from(new Set(aFacturer.map((c) => c.client.id)));
  const users = clientIds.length
    ? await prisma.user.findMany({ where: { id: { in: clientIds } }, select: { id: true, adresseFacturation: true } })
    : [];
  const adresses = Object.fromEntries(users.map((u) => [u.id, u.adresseFacturation]));
  return <FacturesView factures={factures} aFacturer={aFacturer} adresses={adresses} preselection={searchParams.facturer} delais={reglages.facturation} />;
}
