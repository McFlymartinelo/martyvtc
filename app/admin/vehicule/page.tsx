import type { Metadata } from "next";
import { VehiculeView } from "@/components/admin/bureau/VehiculeView";
import { chargerDepenses, chargerDocuments, chargerVehicule } from "@/lib/depenses";

export const metadata: Metadata = { title: "Véhicule" };
export const dynamic = "force-dynamic";

export default async function VehiculePage() {
  const [vehicule, documents, entretiens] = await Promise.all([
    chargerVehicule(),
    chargerDocuments(),
    chargerDepenses({ categorie: { in: ["entretien", "lavage"] } }),
  ]);
  return <VehiculeView vehicule={vehicule} documents={documents} entretiens={entretiens.slice(0, 6)} />;
}
