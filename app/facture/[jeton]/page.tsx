import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FactureDocument } from "@/components/factures/FactureDocument";
import { BoutonImprimer } from "@/components/factures/BoutonImprimer";
import { factureParJeton } from "@/lib/factures";
import { chargerReglages } from "@/lib/reglages";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { jeton: string } }): Promise<Metadata> {
  const f = await factureParJeton(params.jeton);
  return {
    title: f ? `${f.type === "AVOIR" ? "Avoir" : "Facture"} ${f.reference}` : "Facture",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function FacturePublicPage({ params }: { params: { jeton: string } }) {
  const f = await factureParJeton(params.jeton);
  if (!f) notFound();
  const { entreprise } = await chargerReglages();
  return (
    <div className="bureau b-public">
      <FactureDocument f={f} entreprise={entreprise}>
        <div className="b-doc-reponse">
          <div className="b-doc-actions">
            <BoutonImprimer />
          </div>
        </div>
      </FactureDocument>
    </div>
  );
}
