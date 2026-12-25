import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { legal } from "@/config/legal";
import { chargerReglages } from "@/lib/reglages";
import { LegalShell } from "@/components/legal/LegalShell";
import { LegalField } from "@/components/ui/LegalField";

export const metadata: Metadata = { title: "Politique de confidentialité" };

export default async function ConfidentialitePage() {
  const { entreprise: e } = await chargerReglages();
  return (
    <LegalShell
      eyebrow="RGPD"
      title="Politique de confidentialité"
      intro="Quelles données sont collectées, pourquoi, combien de temps et comment exercer vos droits."
    >
      <h2>Responsable du traitement</h2>
      <p>
        <LegalField value={e.nom} />, {brand.contact.email}, est responsable du traitement des données
        collectées sur ce site.
      </p>

      <h2>Données collectées</h2>
      <ul>
        <li>Identité et contact : nom, e-mail, téléphone (compte, réservation, formulaire de contact).</li>
        <li>Données de trajet : adresses de départ/arrivée, date et heure, nombre de passagers.</li>
        <li>
          Données de paiement : traitées directement par Stripe — {brand.name} ne stocke aucune donnée bancaire.
        </li>
        <li>Données techniques : cookie de session nécessaire à la connexion à votre compte.</li>
      </ul>

      <h2>Finalités</h2>
      <p>
        Ces données sont utilisées pour : gérer votre compte et vos réservations, organiser les courses, traiter les
        paiements, répondre à vos demandes de contact, et respecter nos obligations légales et comptables.
      </p>

      <h2>Base légale</h2>
      <p>
        Exécution du contrat de transport (réservation, paiement), intérêt légitime (réponse aux demandes de contact)
        et consentement (formulaire de contact).
      </p>

      <h2>Destinataires</h2>
      <p>
        Les données sont accessibles par {brand.name} uniquement, et transmises aux prestataires techniques
        strictement nécessaires : Stripe (paiement), <LegalField value={legal.hebergement.nom} /> (hébergement), et le
        prestataire d&apos;envoi d&apos;e-mails transactionnels.
      </p>

      <h2>Durée de conservation</h2>
      <p>
        Les données de compte et de réservation sont conservées pendant la durée de la relation commerciale puis
        archivées selon les délais légaux (notamment comptables). Les messages de contact non suivis d&apos;une
        réservation sont supprimés au bout de 3 ans.
      </p>

      <h2>Vos droits</h2>
      <p>
        Conformément au RGPD, vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement, de
        limitation et de portabilité de vos données, ainsi que d&apos;un droit d&apos;opposition. Pour les exercer,
        contactez {brand.contact.email}. Vous pouvez également introduire une réclamation auprès de la CNIL
        (cnil.fr).
      </p>

      <h2>Cookies</h2>
      <p>
        Ce site utilise uniquement un cookie de session strictement nécessaire à l&apos;authentification (connexion à
        votre compte). Aucun cookie de mesure d&apos;audience ou publicitaire n&apos;est déposé à ce jour.
      </p>
    </LegalShell>
  );
}
