import type { StatutReservation } from "@prisma/client";

/** Une course telle que l'admin la manipule côté client (dates en ISO, montants en centimes). */
export type CourseDTO = {
  id: string;
  numero: number;
  dateHeure: string;
  depart: string;
  arrivee: string;
  typeCourse: string;
  zoneDepart: string | null;
  zoneArrivee: string | null;
  statut: StatutReservation;
  montant: number | null;
  paye: number;
  acompteConserve: boolean;
  modesPaiement: string[];
  kilometres: number | null;
  dureeMinutes: number | null;
  nombrePassagers: number;
  nombreBagages: number;
  numeroVol: string | null;
  terminal: string | null;
  siegeEnfant: boolean;
  heuresDisposition: number | null;
  commentaire: string | null;
  notesInternes: string | null;
  source: string;
  passagerNom: string | null;
  passagerTelephone: string | null;
  client: ClientMini;
  /** Facture qui couvre la course (référence F-AAAA-NNNN), s'il y en a une. */
  facture: { id: string; reference: string } | null;
};

export type ClientMini = {
  id: string;
  name: string | null;
  email: string | null;
  telephone: string | null;
  societe: string | null;
  notesClient: string | null;
};

/* ---- libellés et règles partagées (utilisables côté client) ---- */

export const STATUTS: Record<StatutReservation, string> = {
  EN_ATTENTE: "À confirmer",
  CONFIRMEE: "Confirmée",
  TERMINEE: "Terminée",
  ANNULEE: "Annulée",
};

export const TYPES: Record<string, string> = {
  ville: "En ville",
  aeroport: "Aéroport",
  disposition: "Mise à disposition",
};

export const SOURCES: Record<string, string> = {
  site: "Site internet",
  tel: "Téléphone",
  partenaire: "Partenaire / hôtel",
  plateforme: "Plateforme",
  devis: "Devis",
};

export const MODES: Record<string, string> = {
  stripe: "Acompte en ligne",
  carte: "Carte à bord",
  especes: "Espèces",
  virement: "Virement",
};

/** Durée affichée dans l'agenda quand aucune durée n'a été saisie. */
export function dureeCourse(c: Pick<CourseDTO, "dureeMinutes" | "typeCourse" | "heuresDisposition">) {
  if (c.dureeMinutes) return c.dureeMinutes;
  if (c.typeCourse === "disposition") return (c.heuresDisposition ?? 3) * 60;
  if (c.typeCourse === "aeroport") return 60;
  return 40;
}

export function resteDu(c: Pick<CourseDTO, "statut" | "montant" | "paye">) {
  if (c.statut === "ANNULEE" || !c.montant) return 0;
  return Math.max(0, c.montant - c.paye);
}

/** Encaissé sur une course annulée, ni remboursé ni conservé. */
export function aRembourser(c: Pick<CourseDTO, "statut" | "paye" | "acompteConserve">) {
  return c.statut === "ANNULEE" && !c.acompteConserve ? c.paye : 0;
}

export function nomClient(c: ClientMini) {
  return c.name || c.email || c.telephone || "Client sans nom";
}

export function initiales(c: ClientMini) {
  return nomClient(c)
    .split(/[\s@.]+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
