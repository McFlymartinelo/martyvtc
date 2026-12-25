/* Réglages de l'activité : types et valeurs par défaut (sans dépendance serveur). */
import { facturation } from "@/config/facturation";
import { legal } from "@/config/legal";
import { tarifs, zones } from "@/config/tarifs";
import { ELECTRIQUE_DEFAUT, type Electrique } from "@/lib/vehicule-electrique";

/** Tous les montants en centimes TTC. */
export type Tarifs = {
  grille: Record<string, number>;
  prixReservationDefautCents: number;
  supplementNuitPourcent: number;
  nuitDebutHeure: number;
  nuitFinHeure: number;
  siegeEnfantCents: number;
  dispositionHeureCents: number;
  dispositionMinimumHeures: number;
  priseEnChargeCents: number;
  prixKmCents: number;
  courseMinimumCents: number;
  attenteHeureCents: number;
  retourRemisePourcent: number;
  /** Fixe : transport de personnes à 10 %. */
  tvaPourcent: number;
};

export const TARIFS_DEFAUT: Tarifs = {
  grille: { ...tarifs.grille },
  prixReservationDefautCents: tarifs.prixReservationDefautCents,
  supplementNuitPourcent: tarifs.supplementNuitPourcent,
  nuitDebutHeure: tarifs.nuitDebutHeure,
  nuitFinHeure: tarifs.nuitFinHeure,
  siegeEnfantCents: tarifs.siegeEnfantCents,
  dispositionHeureCents: tarifs.dispositionHeureCents,
  dispositionMinimumHeures: tarifs.dispositionMinimumHeures,
  priseEnChargeCents: tarifs.priseEnChargeCents,
  prixKmCents: tarifs.prixKmCents,
  courseMinimumCents: tarifs.courseMinimumCents,
  attenteHeureCents: tarifs.attenteHeureCents,
  retourRemisePourcent: tarifs.retourRemisePourcent,
  tvaPourcent: tarifs.tvaPourcent,
};

/** Clés de la grille : paires de zones triées (« cdg-paris »). */
export const CLES_GRILLE = zones.flatMap((a, i) => zones.slice(i).map((b) => [a.id, b.id].sort().join("-")));

export type Entreprise = {
  nom: string;
  formeJuridique: string;
  siret: string;
  rcs: string;
  tvaIntracommunautaire: string;
  adresse: string;
  directeurPublication: string;
  carteVtc: string;
  registreVtc: string;
  assurance: string;
  mediateurNom: string;
  mediateurUrl: string;
  iban: string;
  bic: string;
};

/** Valeurs de config/legal.ts (« [À COMPLÉTER…] » tant qu'elles ne sont pas renseignées). */
export const ENTREPRISE_DEFAUT: Entreprise = {
  nom: legal.exploitant.nom,
  formeJuridique: legal.exploitant.formeJuridique,
  siret: legal.exploitant.siret,
  rcs: legal.exploitant.rcs,
  tvaIntracommunautaire: legal.exploitant.tvaIntracommunautaire,
  adresse: legal.exploitant.adresse,
  directeurPublication: legal.exploitant.directeurPublication,
  carteVtc: legal.activite.carteVtc,
  registreVtc: legal.activite.registreVtc,
  assurance: legal.activite.assurance,
  mediateurNom: legal.mediateur.nom,
  mediateurUrl: legal.mediateur.url,
  iban: "",
  bic: "",
};

export const CHAMPS_ENTREPRISE: { cle: keyof Entreprise; label: string; aide?: string; large?: boolean }[] = [
  { cle: "nom", label: "Nom de l’exploitant ou raison sociale" },
  { cle: "formeJuridique", label: "Forme juridique", aide: "Ex. Entreprise individuelle, SASU" },
  { cle: "siret", label: "SIRET" },
  { cle: "rcs", label: "RCS (si société)" },
  { cle: "tvaIntracommunautaire", label: "TVA intracommunautaire", aide: "Ou « TVA non applicable, art. 293 B du CGI »", large: true },
  { cle: "adresse", label: "Adresse", large: true },
  { cle: "directeurPublication", label: "Directeur de la publication" },
  { cle: "carteVtc", label: "N° de carte professionnelle VTC" },
  { cle: "registreVtc", label: "N° au registre des VTC" },
  { cle: "assurance", label: "Assurance RC pro (assureur et n° de police)", large: true },
  { cle: "mediateurNom", label: "Médiateur de la consommation" },
  { cle: "mediateurUrl", label: "Site du médiateur" },
  { cle: "iban", label: "IBAN (affiché sur les factures)" },
  { cle: "bic", label: "BIC" },
];

export type Facturation = { delaiParticulierJours: number; delaiProJours: number };
export const FACTURATION_DEFAUT: Facturation = {
  delaiParticulierJours: facturation.delaiParticulierJours,
  delaiProJours: facturation.delaiProJours,
};

export type Reglages = { tarifs: Tarifs; entreprise: Entreprise; facturation: Facturation; electrique: Electrique };
export const REGLAGES_DEFAUT: Reglages = { tarifs: TARIFS_DEFAUT, entreprise: ENTREPRISE_DEFAUT, facturation: FACTURATION_DEFAUT, electrique: ELECTRIQUE_DEFAUT };

/** Un champ est renseigné s'il n'est ni vide ni un « [À COMPLÉTER…] ». */
export const renseigne = (v: string | null | undefined) => (v && v.trim() && !v.trim().startsWith("[") ? v.trim() : null);

/** Mentions vendeur obligatoires sur une facture qui manquent encore. */
export function mentionsManquantes(e: Entreprise) {
  return (
    [
      ["nom de l’exploitant", e.nom],
      ["SIRET", e.siret],
      ["adresse", e.adresse],
      ["TVA intracommunautaire ou mention d’exonération", e.tvaIntracommunautaire],
    ] as const
  )
    .filter(([, v]) => !renseigne(v))
    .map(([k]) => k);
}

/** « À partir de » pour l'affichage public, déduits de la grille. */
export function prixAppel(t: Tarifs) {
  const aeroports = Object.entries(t.grille).filter(([k]) => /cdg|orly|beauvais/.test(k) && !/^(cdg|orly|beauvais)-(cdg|orly|beauvais)$/.test(k));
  return {
    ville: t.grille["paris-paris"] ?? t.courseMinimumCents,
    aeroport: aeroports.length ? Math.min(...aeroports.map(([, v]) => v)) : t.prixReservationDefautCents,
    disposition: t.dispositionHeureCents,
  };
}
