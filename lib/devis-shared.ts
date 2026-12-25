import { tarifs } from "@/config/tarifs";
import type { ClientMini } from "@/lib/admin-courses-shared";

/* Types et libellés des devis, sans dépendance serveur (utilisables côté client). */

export type LigneDevis = { libelle: string; quantite: number; prixUnitaireCents: number };

export type StatutDevis = "BROUILLON" | "ENVOYE" | "ACCEPTE" | "REFUSE";
/** Statut affiché : un devis envoyé dont la validité est dépassée est « expiré ». */
export type StatutDevisAffiche = StatutDevis | "EXPIRE";

export type DevisDTO = {
  id: string;
  reference: string;
  statut: StatutDevis;
  client: ClientMini;
  objet: string | null;
  dateHeure: string | null;
  depart: string | null;
  arrivee: string | null;
  typeCourse: string;
  zoneDepart: string | null;
  zoneArrivee: string | null;
  kilometres: number | null;
  dureeMinutes: number | null;
  nombrePassagers: number;
  heuresDisposition: number | null;
  siegeEnfant: boolean;
  lignes: LigneDevis[];
  totalCents: number;
  validiteJours: number;
  message: string | null;
  jeton: string;
  envoyeLe: string | null;
  reponduLe: string | null;
  expireLe: string;
  createdAt: string;
  reservation: { id: string; numero: number } | null;
};

export const STATUTS_DEVIS: Record<StatutDevisAffiche, string> = {
  BROUILLON: "Brouillon",
  ENVOYE: "Envoyé",
  ACCEPTE: "Accepté",
  REFUSE: "Refusé",
  EXPIRE: "Expiré",
};

export function referenceDevis(annee: number, sequence: number) {
  return `D-${annee}-${String(sequence).padStart(3, "0")}`;
}

export function totalLignes(lignes: LigneDevis[]) {
  return lignes.reduce((s, l) => s + Math.round(l.quantite * l.prixUnitaireCents), 0);
}

export function htDe(ttcCents: number) {
  return Math.round(ttcCents / (1 + tarifs.tvaPourcent / 100));
}

/** Fin de validité : à partir de l'envoi, ou de la création tant qu'il n'est pas envoyé. */
export function expirationDevis(d: { envoyeLe: Date | string | null; createdAt: Date | string; validiteJours: number }) {
  const depart = new Date(d.envoyeLe ?? d.createdAt);
  return new Date(depart.getTime() + d.validiteJours * 864e5);
}

export function statutAffiche(d: Pick<DevisDTO, "statut" | "expireLe">, now = new Date()): StatutDevisAffiche {
  return d.statut === "ENVOYE" && new Date(d.expireLe) < now ? "EXPIRE" : d.statut;
}

/** Une course peut être créée si le devis est accepté, pas encore converti, et décrit un trajet daté. */
export function convertible(d: DevisDTO) {
  return d.statut === "ACCEPTE" && !d.reservation && !!d.dateHeure && !!d.depart && !!(d.arrivee || d.typeCourse === "disposition");
}
