import { brand } from "@/config/brand";
import { zones, type ZoneId } from "@/config/tarifs";
import { TARIFS_DEFAUT, type Tarifs } from "@/lib/reglages-shared";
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

export function estNuit(date?: Date | string | null, t: Tarifs = TARIFS_DEFAUT) {
  if (!date) return false;
  const hour = heureDe(date);
  // 0 h – 6 h : la plage tient dans la journée ; 22 h – 6 h : elle passe minuit
  if (t.nuitDebutHeure <= t.nuitFinHeure) return hour >= t.nuitDebutHeure && hour < t.nuitFinHeure;
  return hour >= t.nuitDebutHeure || hour < t.nuitFinHeure;
}

/** `t` : tarifs en vigueur (réglages de l'admin) ; par défaut ceux de config/tarifs.ts. */
export function estimerDevis(input: QuoteInput, t: Tarifs = TARIFS_DEFAUT): Quote {
  let baseCents: number = t.prixReservationDefautCents;
  let label = "Course";

  if (input.typeCourse === "disposition") {
    const heures = Math.max(
      t.dispositionMinimumHeures,
      input.heuresDisposition ?? t.dispositionMinimumHeures,
    );
    baseCents = t.dispositionHeureCents * heures;
    label = `Mise à disposition · ${heures} h`;
  } else {
    const key = grilleKey(input.zoneDepart, input.zoneArrivee);
    baseCents = t.grille[key] ?? t.prixReservationDefautCents;
    const from = zones.find((zone) => zone.id === input.zoneDepart)?.label ?? input.zoneDepart;
    const to = zones.find((zone) => zone.id === input.zoneArrivee)?.label ?? input.zoneArrivee;
    label = input.typeCourse === "aeroport" ? `Aéroport · ${from} → ${to}` : `${from} → ${to}`;
  }

  const nuit = estNuit(input.dateHeure, t);
  const supplementNuitCents = nuit ? Math.round((baseCents * t.supplementNuitPourcent) / 100) : 0;
  const siegeEnfantCents = input.siegeEnfant ? t.siegeEnfantCents : 0;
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

export type TarifItineraireInput = {
  typeCourse: TypeCourse;
  zoneDepart: ZoneId | null;
  zoneArrivee: ZoneId | null;
  km: number;
  dateHeure?: Date | string | null;
  heuresDisposition?: number;
  attenteHeures?: number;
  allerRetour?: boolean;
  siegeEnfant?: boolean;
};

export type TarifItineraire = {
  mode: "Forfait" | "Au kilomètre" | "Mise à disposition";
  lignes: { libelle: string; cents: number }[];
  totalCents: number;
  htCents: number;
  tvaCents: number;
  acompteCents: number;
  estNuit: boolean;
};

const euros = (c: number) => `${(c / 100).toLocaleString("fr-FR", { minimumFractionDigits: c % 100 ? 2 : 0 })} €`;

/**
 * Prix d'un itinéraire calculé sur la carte : forfait de la grille quand les deux
 * zones sont connues, sinon prise en charge + kilomètres. Arrondi à 0,50 €.
 */
export function tarifierItineraire(input: TarifItineraireInput, t: Tarifs = TARIFS_DEFAUT): TarifItineraire {
  const lignes: TarifItineraire["lignes"] = [];
  let mode: TarifItineraire["mode"];

  if (input.typeCourse === "disposition") {
    const h = Math.max(t.dispositionMinimumHeures, input.heuresDisposition ?? t.dispositionMinimumHeures);
    mode = "Mise à disposition";
    lignes.push({ libelle: `Mise à disposition, ${h} h × ${euros(t.dispositionHeureCents)}`, cents: h * t.dispositionHeureCents });
  } else {
    const cle = input.zoneDepart && input.zoneArrivee ? grilleKey(input.zoneDepart, input.zoneArrivee) : null;
    const forfait = cle ? t.grille[cle] : undefined;
    if (forfait != null && input.zoneDepart && input.zoneArrivee) {
      mode = "Forfait";
      lignes.push({ libelle: `Forfait ${labelZone(input.zoneDepart)} → ${labelZone(input.zoneArrivee)}`, cents: forfait });
    } else {
      mode = "Au kilomètre";
      const cents = Math.max(t.courseMinimumCents, Math.round(t.priseEnChargeCents + input.km * t.prixKmCents));
      lignes.push({
        libelle: `Prise en charge ${euros(t.priseEnChargeCents)} + ${input.km.toFixed(1).replace(".", ",")} km × ${euros(t.prixKmCents)}`,
        cents,
      });
    }
  }

  let total = lignes[0].cents;
  if (input.attenteHeures) {
    const c = Math.round(input.attenteHeures * t.attenteHeureCents);
    total += c;
    lignes.push({ libelle: `Attente, ${String(input.attenteHeures).replace(".", ",")} h`, cents: c });
  }
  const nuit = estNuit(input.dateHeure, t);
  if (nuit) {
    const c = Math.round((total * t.supplementNuitPourcent) / 100);
    total += c;
    lignes.push({ libelle: `Supplément nuit, ${t.supplementNuitPourcent} %`, cents: c });
  }
  if (input.siegeEnfant && t.siegeEnfantCents) {
    total += t.siegeEnfantCents;
    lignes.push({ libelle: "Siège enfant", cents: t.siegeEnfantCents });
  }
  if (input.allerRetour && input.typeCourse !== "disposition") {
    const c = Math.round((total * (100 - t.retourRemisePourcent)) / 100);
    total += c;
    lignes.push({ libelle: `Retour, remise ${t.retourRemisePourcent} %`, cents: c });
  }

  const totalCents = Math.round(total / 50) * 50;
  if (totalCents !== total) lignes.push({ libelle: "Arrondi", cents: totalCents - total });
  const htCents = Math.round(totalCents / (1 + t.tvaPourcent / 100));
  return {
    mode,
    lignes,
    totalCents,
    htCents,
    tvaCents: totalCents - htCents,
    acompteCents: Math.round((totalCents * brand.acomptePourcent) / 100),
    estNuit: nuit,
  };
}
