import type { Metadata } from "next";
import { DevisListView } from "@/components/admin/bureau/DevisListView";
import { chargerDevis } from "@/lib/devis";

export const metadata: Metadata = { title: "Devis" };
export const dynamic = "force-dynamic";

export default async function DevisPage() {
  const devis = await chargerDevis();
  return <DevisListView devis={devis} />;
}
