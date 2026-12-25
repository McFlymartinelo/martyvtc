import { heureMinuteParis, ymdInZone } from "@/lib/dates";

const PARIS = "Europe/Paris";

/** 65 € ou 19,50 € : pas de décimales inutiles. */
export function eur(cents: number) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function eur2(cents: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
}

/** « 6 h 15 », « 13 h » */
export function heure(iso: string | Date) {
  const [h, m] = heureMinuteParis(new Date(iso)).split(":");
  return m === "00" ? `${Number(h)} h` : `${Number(h)} h ${m}`;
}

/** « ven. 8 janv. » */
export function jourCourt(iso: string | Date) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: PARIS, weekday: "short", day: "numeric", month: "short" }).format(
    new Date(iso),
  );
}

/** « vendredi 8 janvier 2027 » */
export function jourLong(iso: string | Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: PARIS,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

/** Valeur pour un champ datetime-local, en heure de Paris. */
export function versChampDate(iso: string | Date) {
  const d = new Date(iso);
  return `${ymdInZone(d)}T${heureMinuteParis(d)}`;
}

export function duree(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}
