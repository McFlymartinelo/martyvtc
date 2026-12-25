/* Types et calculs des factures, sans dépendance serveur (utilisables côté client). */

export type TypeFacture = "FACTURE" | "AVOIR";

export type LigneFacture = { libelle: string; quantite: number; prixUnitaireCents: number };

/** État de paiement affiché. */
export type EtatFacture = "PAYEE" | "PARTIELLE" | "A_PAYER" | "EN_RETARD" | "ANNULEE" | "AVOIR";

export type FactureDTO = {
  id: string;
  reference: string;
  type: TypeFacture;
  userId: string;
  clientNom: string;
  clientSociete: string | null;
  clientAdresse: string | null;
  clientEmail: string | null;
  clientTelephone: string | null;
  lignes: LigneFacture[];
  totalCents: number;
  tvaPourcent: number;
  emiseLe: string;
  echeance: string;
  mention: string | null;
  jeton: string;
  envoyeLe: string | null;
  origine: { id: string; reference: string } | null;
  avoir: { id: string; reference: string } | null;
  courses: { id: string; numero: number; dateHeure: string; montant: number; paye: number }[];
  /** Encaissé sur les courses de la facture (centimes). */
  paye: number;
  reste: number;
  etat: EtatFacture;
};

export const ETATS_FACTURE: Record<EtatFacture, string> = {
  PAYEE: "Payée",
  PARTIELLE: "Payée en partie",
  A_PAYER: "À payer",
  EN_RETARD: "En retard",
  ANNULEE: "Annulée par avoir",
  AVOIR: "Avoir",
};

/** Classe de pastille (mêmes couleurs que les statuts de course). */
export const CHIP_FACTURE: Record<EtatFacture, string> = {
  PAYEE: "CONFIRMEE",
  PARTIELLE: "EN_ATTENTE",
  A_PAYER: "EN_ATTENTE",
  EN_RETARD: "ANNULEE",
  ANNULEE: "TERMINEE",
  AVOIR: "TERMINEE",
};

export function referenceFacture(type: TypeFacture, annee: number, sequence: number) {
  return `${type === "AVOIR" ? "AV" : "F"}-${annee}-${String(sequence).padStart(4, "0")}`;
}

export function totalLignesFacture(lignes: LigneFacture[]) {
  return lignes.reduce((s, l) => s + Math.round(l.quantite * l.prixUnitaireCents), 0);
}

export function htFacture(ttcCents: number, tvaPourcent: number) {
  return Math.round(ttcCents / (1 + tvaPourcent / 100));
}

export function etatFacture(
  f: { type: TypeFacture; totalCents: number; echeance: Date | string; annulee: boolean },
  paye: number,
  now = new Date(),
): EtatFacture {
  if (f.type === "AVOIR") return "AVOIR";
  if (f.annulee) return "ANNULEE";
  if (paye >= f.totalCents) return "PAYEE";
  // échéance au jour près : en retard le lendemain de la date limite
  const limite = new Date(f.echeance).getTime() + 864e5;
  if (now.getTime() > limite) return "EN_RETARD";
  return paye > 0 ? "PARTIELLE" : "A_PAYER";
}
