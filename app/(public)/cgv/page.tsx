import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/config/brand";
import { chargerReglages } from "@/lib/reglages";
import { tarifs } from "@/config/tarifs";
import { LegalShell } from "@/components/legal/LegalShell";
import { LegalField } from "@/components/ui/LegalField";

export const metadata: Metadata = { title: "Conditions générales de vente" };

export default async function CgvPage() {
  const { entreprise: e, tarifs: t } = await chargerReglages();
  return (
    <LegalShell
      eyebrow="Conditions"
      title="Conditions générales de vente"
      intro="Les règles applicables à la réservation et à l'exécution des prestations de transport."
    >
      <h2>1. Objet et prestataire</h2>
      <p>
        Les présentes conditions régissent les prestations de transport de personnes avec chauffeur (VTC) proposées
        par <LegalField value={e.nom} />, titulaire de la carte professionnelle VTC n°{" "}
        <LegalField value={e.carteVtc} />, via le site {brand.name}.
      </p>

      <h2>2. Réservation</h2>
      <p>
        La réservation s&apos;effectue en ligne via le formulaire de réservation ou par WhatsApp. Elle n&apos;est
        considérée comme confirmée qu&apos;après paiement de l&apos;acompte (le cas échéant) ou confirmation explicite
        du chauffeur. Le tarif définitif dépend du trajet, de l&apos;horaire et du nombre de passagers ; le devis
        affiché avant réservation est indicatif. {tarifs.mention}
      </p>

      <h2>3. Prix et paiement</h2>
      <p>
        {brand.acomptePourcent < 100 ? (
          <>
            Un acompte de {brand.acomptePourcent}% du montant estimé est réglé en ligne par carte bancaire au moment
            de la réservation. Le solde est réglé directement au chauffeur, par le moyen convenu (carte, espèces), à
            l&apos;issue de la course.
          </>
        ) : (
          <>La totalité du montant estimé est réglée en ligne par carte bancaire au moment de la réservation.</>
        )}{" "}
        Un supplément de {t.supplementNuitPourcent}% s&apos;applique aux courses effectuées entre{" "}
        {t.nuitDebutHeure}h et {t.nuitFinHeure}h.
      </p>

      <h2>4. Annulation</h2>
      <p>
        Annulation :{" "}
        {tarifs.extras.find((extra) => extra.nom.toLowerCase().includes("annulation"))?.valeur ??
          "gratuite jusqu'à 4 h avant l'heure de prise en charge"}
        . En cas d&apos;annulation tardive ou d&apos;absence du client au point de rendez-vous, l&apos;acompte versé
        peut être retenu. L&apos;annulation en ligne est disponible dans votre espace client jusqu&apos;à 4 h avant
        la prise en charge.
      </p>

      <h2>5. Responsabilité</h2>
      <p>
        Le prestataire est couvert par une assurance responsabilité civile professionnelle (
        <LegalField value={e.assurance} />) couvrant le transport de personnes. Le client s&apos;engage à
        respecter les consignes de sécurité du véhicule.
      </p>

      <h2>6. Données personnelles</h2>
      <p>
        Les informations collectées lors de la réservation sont utilisées pour l&apos;exécution du contrat de
        transport. Voir la{" "}
        <Link href="/confidentialite">politique de confidentialité</Link>.
      </p>

      <h2>7. Litiges</h2>
      <p>
        En cas de litige, le client peut recourir au médiateur de la consommation :{" "}
        <LegalField value={e.mediateurNom} /> (<LegalField value={e.mediateurUrl} />).
      </p>
    </LegalShell>
  );
}
