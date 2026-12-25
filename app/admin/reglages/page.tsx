import type { Metadata } from "next";
import { ReglagesView } from "@/components/admin/bureau/ReglagesView";
import { prisma } from "@/lib/prisma";
import { chargerReglages } from "@/lib/reglages";

export const metadata: Metadata = { title: "Réglages" };
export const dynamic = "force-dynamic";

export default async function ReglagesPage() {
  const [reglages, tarifsModifies] = await Promise.all([chargerReglages(), prisma.reglage.count({ where: { cle: "tarifs" } })]);
  return <ReglagesView reglages={reglages} tarifsModifies={tarifsModifies > 0} />;
}
