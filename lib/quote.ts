import { brand } from "@/config/brand";
import { tarifs, zones, type ZoneId } from "@/config/tarifs";
import { heureParis, parseDateHeureParis } from "@/lib/dates";

export type TypeCourse = "ville" | "aeroport" | "disposition";

export type QuoteInput = {
  typeCourse: TypeCourse;
  zoneDepart: ZoneId;
  zoneArrivee: ZoneId;
  dateHeure?: Date | string | null;
  heuresDisposition?: number;
  siegeEnfant?: boolean;
};

export type Quote = {
  baseCents: number;
  supplementNuitCents: number;
  siegeEnfantCents: number;
  totalCents: number;
  aReglerCents: number;
  estNuit: boolean;
  label: string;
};

function grilleKey(a: ZoneId, b: ZoneId) {
  return [a, b].sort().join("-");
}

function heureDe(date: Date | string) {
  if (typeof date === "string") {
    const local = date.match(/T(\d{2}):/);
    if (local && !/[zZ]$|[+-]\d{2}:\d{2}$/.test(date)) return Number(local[1]);
    return heureParis(parseDateHeureParis(date));
  }
  return heureParis(date);
}

export function estNuit(date?: Date | string | null) {
  if (!date) return false;
  const hour = heureDe(date);
  return hour >= tarifs.nuitDebutHeure || hour < tarifs.nuitFinHeure;
}

export function estimerDevis(input: QuoteInput): Quote {
  let baseCents: number = tarifs.prixReservationDefautCents;
  let label = "Course";

  if (input.typeCourse === "disposition") {
    const heures = Math.max(
      tarifs.dispositionMinimumHeures,
      input.heuresDisposition ?? tarifs.dispositionMinimumHeures,
    );
    baseCents = tarifs.dispositionHeureCents * heures;
    label = `Mise à disposition · ${heures} h`;
  } else {
    const key = grilleKey(input.zoneDepart, input.zoneArrivee);
    baseCents = tarifs.grille[key as keyof typeof tarifs.grille] ?? tarifs.prixReservationDefautCents;
    const from = zones.find((zone) => zone.id === input.zoneDepart)?.label ?? input.zoneDepart;
    const to = zones.find((zone) => zone.id === input.zoneArrivee)?.label ?? input.zoneArrivee;
    label = input.typeCourse === "aeroport" ? `Aéroport · ${from} → ${to}` : `${from} → ${to}`;
  }

  const nuit = estNuit(input.dateHeure);
  const supplementNuitCents = nuit ? Math.round((baseCents * tarifs.supplementNuitPourcent) / 100) : 0;
  const siegeEnfantCents = input.siegeEnfant ? tarifs.siegeEnfantCents : 0;
  const totalCents = baseCents + supplementNuitCents + siegeEnfantCents;
  const aReglerCents = brand.paiementAvantCourse
    ? Math.round((totalCents * brand.acomptePourcent) / 100)
    : 0;

  return {
    baseCents,
    supplementNuitCents,
    siegeEnfantCents,
    totalCents,
    aReglerCents,
    estNuit: nuit,
    label,
  };
}

export function labelZone(id: ZoneId) {
  return zones.find((zone) => zone.id === id)?.label ?? id;
}
