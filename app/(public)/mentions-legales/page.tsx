import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { legal } from "@/config/legal";
import { chargerReglages } from "@/lib/reglages";
import { LegalShell } from "@/components/legal/LegalShell";
import { LegalField } from "@/components/ui/LegalField";

export const metadata: Metadata = { title: "Mentions légales" };

export default async function MentionsLegalesPage() {
  const { entreprise: e } = await chargerReglages();
  return (
    <LegalShell
      eyebrow="Informations légales"
      title="Mentions légales"
      intro="Informations relatives à l'éditeur du site, à l'activité VTC et à l'hébergement."
    >
      <h2>Éditeur du site</h2>
      <p>
        <LegalField value={e.nom} /> — <LegalField value={e.formeJuridique} />
        <br />
        SIRET : <LegalField value={e.siret} />
        <br />
        RCS : <LegalField value={e.rcs} />
        <br />
        TVA intracommunautaire : <LegalField value={e.tvaIntracommunautaire} />
        <br />
        Adresse : <LegalField value={e.adresse} />
        <br />
        Directeur de la publication : <LegalField value={e.directeurPublication} />
        <br />
        Contact : {brand.contact.email} · {brand.contact.telephone}
      </p>

      <h2>Activité VTC</h2>
      <p>
        {brand.legalName} exerce une activité de transport de personnes avec chauffeur (VTC), soumise à inscription
        au registre des exploitants VTC.
        <br />
        N° de carte professionnelle VTC : <LegalField value={e.carteVtc} />
        <br />
        N° d&apos;immatriculation au registre VTC : <LegalField value={e.registreVtc} />
        <br />
        Assurance responsabilité civile professionnelle : <LegalField value={e.assurance} />
      </p>

      <h2>Hébergement</h2>
      <p>
        <LegalField value={legal.hebergement.nom} />
        <br />
        Adresse : <LegalField value={legal.hebergement.adresse} />
        <br />
        Téléphone : <LegalField value={legal.hebergement.telephone} />
      </p>

      <h2>Propriété intellectuelle</h2>
      <p>
        L&apos;ensemble des contenus présents sur ce site (textes, logo, mise en page) est la propriété de{" "}
        {e.nom.startsWith("[À COMPLÉTER") ? brand.legalName : e.nom}, sauf mention
        contraire. Toute reproduction sans autorisation préalable est interdite.
      </p>

      <h2>Médiation de la consommation</h2>
      <p>
        Conformément à l&apos;article L. 616-1 du Code de la consommation, en cas de litige, le client peut recourir
        gratuitement au service de médiation : <LegalField value={e.mediateurNom} /> —{" "}
        <LegalField value={e.mediateurUrl} />.
      </p>
    </LegalShell>
  );
}
