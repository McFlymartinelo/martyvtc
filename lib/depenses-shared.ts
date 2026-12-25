/* Dépenses, véhicule et documents : types et calculs sans dépendance serveur. */

/** Postes de dépense, avec le taux de TVA proposé par défaut (modifiable à la saisie). */
export const CATEGORIES = {
  carburant: { label: "Carburant & recharge", tva: 20 },
  peage: { label: "Péages & parkings", tva: 20 },
  vehicule: { label: "Véhicule (loyer, crédit)", tva: 20 },
  entretien: { label: "Entretien & réparations", tva: 20 },
  lavage: { label: "Lavage", tva: 20 },
  assurance: { label: "Assurance", tva: 0 },
  telephone: { label: "Téléphone & internet", tva: 20 },
  logiciel: { label: "Logiciels & commissions", tva: 20 },
  banque: { label: "Frais bancaires", tva: 0 },
  equipement: { label: "Équipement & tenue", tva: 20 },
  formation: { label: "Formation & licences", tva: 0 },
  autre: { label: "Autre", tva: 20 },
} as const;
export type Categorie = keyof typeof CATEGORIES;
export const estCategorie = (v: string): v is Categorie => v in CATEGORIES;
export const libelleCategorie = (v: string) => (estCategorie(v) ? CATEGORIES[v].label : v);

export const MODES_DEPENSE = {
  carte: "Carte",
  prelevement: "Prélèvement",
  virement: "Virement",
  especes: "Espèces",
  cheque: "Chèque",
} as const;
export type ModeDepense = keyof typeof MODES_DEPENSE;

export const TAUX_TVA = [0, 5.5, 10, 20] as const;

export type DepenseDTO = {
  id: string;
  date: string;
  categorie: string;
  libelle: string;
  fournisseur: string | null;
  montantCents: number;
  tvaPourcent: number;
  modePaiement: string;
  kilometrage: number | null;
  /** Litres, ou kWh pour un véhicule électrique. */
  litres: number | null;
  vehiculeId: string | null;
  justificatif: { id: string; nom: string; type: string } | null;
};

/** TVA comprise dans un montant TTC. */
export function tvaDe(ttcCents: number, taux: number) {
  return ttcCents - Math.round(ttcCents / (1 + taux / 100));
}

export type MoisResultat = {
  /** AAAA-MM */
  mois: string;
  caTtc: number;
  caHt: number;
  courses: number;
  km: number;
  depensesTtc: number;
  depensesHt: number;
  tvaDeductible: number;
  parCategorie: Record<string, number>; // HT
  resultat: number;
  tvaNette: number;
};

export type DocumentDTO = {
  id: string;
  nom: string;
  reference: string | null;
  echeance: string | null;
  notes: string | null;
  justificatif: { id: string; nom: string; type: string } | null;
};

export type EtatDocument = { label: string; chip: string; jours: number | null; alerte: "rouge" | "laiton" | null };

/** Statut d'un document selon son échéance. */
export function etatDocument(echeance: string | Date | null, now = new Date()): EtatDocument {
  if (!echeance) return { label: "Sans échéance", chip: "TERMINEE", jours: null, alerte: null };
  const jours = Math.ceil((new Date(echeance).getTime() - now.getTime()) / 864e5);
  if (jours < 0) return { label: "Expiré", chip: "ANNULEE", jours, alerte: "rouge" };
  if (jours <= 30) return { label: "À renouveler", chip: "ANNULEE", jours, alerte: "rouge" };
  if (jours <= 60) return { label: "Bientôt", chip: "EN_ATTENTE", jours, alerte: "laiton" };
  return { label: "À jour", chip: "CONFIRMEE", jours, alerte: null };
}

export type VehiculeDTO = {
  id: string;
  modele: string;
  immatriculation: string;
  couleur: string | null;
  places: number;
  energie: string | null;
  miseEnCirculation: string | null;
  kmProchaineRevision: number | null;
  kmActuel: number | null;
  dernierReleve: string | null;
  /** km par jour, sur les relevés des quatre derniers mois */
  rythmeKmJour: number | null;
  /** L/100 km (kWh/100 km en électrique) d'après les pleins renseignés */
  consommation: number | null;
  releves: { id: string; date: string; km: number }[];
};

/** Kilomètres restants avant la révision et date estimée au rythme actuel. */
export function prochaineRevision(v: Pick<VehiculeDTO, "kmActuel" | "kmProchaineRevision" | "rythmeKmJour">, now = new Date()) {
  if (v.kmActuel == null || v.kmProchaineRevision == null) return null;
  const reste = v.kmProchaineRevision - v.kmActuel;
  const date = v.rythmeKmJour && v.rythmeKmJour > 0 && reste > 0 ? new Date(now.getTime() + (reste / v.rythmeKmJour) * 864e5) : null;
  return { reste, date };
}

/** Seuil d'alerte avant la révision. */
export const ALERTE_REVISION_KM = 2000;
