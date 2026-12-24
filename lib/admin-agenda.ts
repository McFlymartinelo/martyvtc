/** Calendrier en jours « YYYY-MM-DD » (heure de Paris), sans dépendre du fuseau du serveur. */

export function ymdValide(v: string | undefined): v is string {
  return !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
}

function toUtc(ymd: string) {
  return new Date(`${ymd}T00:00:00Z`);
}

export function ajouterJours(ymd: string, n: number) {
  const d = toUtc(ymd);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 0 = lundi … 6 = dimanche */
export function jourSemaine(ymd: string) {
  return (toUtc(ymd).getUTCDay() + 6) % 7;
}

export function lundiDe(ymd: string) {
  return ajouterJours(ymd, -jourSemaine(ymd));
}

export function premierDuMois(ymd: string) {
  return `${ymd.slice(0, 7)}-01`;
}

export function ajouterMois(ymd: string, n: number) {
  const [y, m] = ymd.split("-").map(Number);
  const idx = y * 12 + (m - 1) + n;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}-01`;
}

/** Les 42 jours (6 semaines) affichés pour le mois contenant `ymd`. */
export function grilleMois(ymd: string) {
  const debut = lundiDe(premierDuMois(ymd));
  return Array.from({ length: 42 }, (_, i) => ajouterJours(debut, i));
}

export const MOIS_LONG = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];
export const MOIS_COURT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
export const JOURS_COURT = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];

export function libelleJour(ymd: string) {
  const [, m, d] = ymd.split("-").map(Number);
  return `${d} ${MOIS_COURT[m - 1]}`;
}
