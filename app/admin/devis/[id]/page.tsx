import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DevisEditor } from "@/components/admin/bureau/DevisEditor";
import { chargerClientsMini } from "@/lib/admin-courses";
import { chargerUnDevis } from "@/lib/devis";

export const metadata: Metadata = { title: "Devis" };
export const dynamic = "force-dynamic";

export default async function DevisDetailPage({ params }: { params: { id: string } }) {
  const [devis, clients] = await Promise.all([params.id === "nouveau" ? null : chargerUnDevis(params.id), chargerClientsMini()]);
  if (params.id !== "nouveau" && !devis) notFound();
  return <DevisEditor key={devis?.id ?? "nouveau"} devis={devis} clients={clients} />;
}
