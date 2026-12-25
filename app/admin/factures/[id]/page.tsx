import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { FactureActions } from "@/components/admin/bureau/FactureActions";
import { FactureDocument } from "@/components/factures/FactureDocument";
import { chargerUneFacture } from "@/lib/factures";
import { chargerReglages, mentionsManquantes } from "@/lib/reglages";

export const metadata: Metadata = { title: "Facture" };
export const dynamic = "force-dynamic";

export default async function FacturePage({ params }: { params: { id: string } }) {
  const f = await chargerUneFacture(params.id);
  if (!f) notFound();
  const { entreprise } = await chargerReglages();
  const manquantes = mentionsManquantes(entreprise);
  return (
    <>
      <PageHead
        title={
          <>
            {f.type === "AVOIR" ? "Avoir" : "Facture"} <span className="num">{f.reference}</span>
          </>
        }
      >
        <Link className="b-btn ghost" href="/admin/factures">
          ‹ Toutes les factures
        </Link>
      </PageHead>
      <div className="b-page">
        {manquantes.length ? (
          <p className="b-note" style={{ marginBottom: 16 }}>
            Mentions obligatoires à compléter dans <Link href="/admin/reglages">Réglages</Link> avant d’envoyer de vraies factures : {manquantes.join(", ")}.
          </p>
        ) : null}
        <div className="b-facture">
          <FactureDocument f={f} entreprise={entreprise} />
          <FactureActions f={f} />
        </div>
      </div>
    </>
  );
}
