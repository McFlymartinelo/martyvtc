/* Van électrique : consommation, coût de l'énergie, recharge et enchaînement des courses (sans dépendance serveur). */
import { ymdInZone } from "@/lib/dates";

export type Electrique = {
  /** Capacité réellement utilisable. */
  batterieKwh: number;
  /** kWh/100 km par temps doux, mesurés au tableau de bord (hors pertes de recharge). */
  consoKwh100: number;
  /** Surconsommation de novembre à mars (chauffage, batterie froide). */
  surconsoHiverPourcent: number;
  /** Puissance moyenne tenue sur une borne rapide entre 10 et 80 %. */
  puissanceKw: number;
  /** Détour vers la borne, branchement, paiement. */
  rechargeFixeMinutes: number;
  /** Après une course, on recharge si la batterie passe sous ce niveau. */
  seuilRechargePourcent: number;
  /** Niveau visé à la borne (au-delà de 80 %, la charge ralentit beaucoup). */
  cibleRechargePourcent: number;
  /** Niveau sous lequel on ne veut jamais descendre. */
  reservePourcent: number;
  prixDomicileCents: number;
  prixBorneCents: number;
  /** Part des kWh pris sur borne publique. */
  partBornePourcent: number;
  /** Kilomètres à vide après une course, en % du trajet client. */
  retourCourtPourcent: number;
  retourLongPourcent: number;
};

/**
 * Base : Mercedes EQV 300 (90 kWh utiles, 10-80 % en 41 min soit 96 kW de moyenne,
 * 25 kWh/100 par temps doux et 32 par grand froid selon ev-database.org).
 * Prix du kWh : ordres de grandeur 2026, à remplacer par les vrais contrats.
 */
export const ELECTRIQUE_DEFAUT: Electrique = {
  batterieKwh: 90,
  consoKwh100: 26,
  surconsoHiverPourcent: 25,
  puissanceKw: 95,
  rechargeFixeMinutes: 10,
  seuilRechargePourcent: 50,
  cibleRechargePourcent: 80,
  reservePourcent: 15,
  prixDomicileCents: 20,
  prixBorneCents: 55,
  partBornePourcent: 30,
  retourCourtPourcent: 50,
  retourLongPourcent: 100,
};

/** Pertes entre la prise et la batterie : on paie environ 10 % de plus que ce que l'on roule. */
const PERTES_RECHARGE = 1.1;
/** En deçà, la course suivante se trouve souvent à proximité : retour « court ». */
export const TRAJET_COURT_KM = 25;
const TVA_ENERGIE = 1.2;
const JOUR_MS = 864e5;

/** Distance et durée habituelles entre zones, quand l'itinéraire n'a pas été calculé. */
const TRAJETS_ZONES: Record<string, { km: number; minutes: number }> = {
  "banlieue-banlieue": { km: 14, minutes: 40 },
  "banlieue-beauvais": { km: 90, minutes: 90 },
  "banlieue-cdg": { km: 35, minutes: 55 },
  "banlieue-orly": { km: 22, minutes: 45 },
  "banlieue-paris": { km: 13, minutes: 40 },
  "beauvais-beauvais": { km: 5, minutes: 20 },
  "beauvais-cdg": { km: 78, minutes: 75 },
  "beauvais-orly": { km: 105, minutes: 100 },
  "beauvais-paris": { km: 88, minutes: 85 },
  "cdg-cdg": { km: 5, minutes: 20 },
  "cdg-orly": { km: 48, minutes: 65 },
  "cdg-paris": { km: 32, minutes: 55 },
  "orly-orly": { km: 5, minutes: 20 },
  "orly-paris": { km: 19, minutes: 45 },
  "paris-paris": { km: 7, minutes: 30 },
};

export type Trajet = {
  typeCourse: string;
  zoneDepart?: string | null;
  zoneArrivee?: string | null;
  kilometres?: number | null;
  dureeMinutes?: number | null;
  heuresDisposition?: number | null;
  commentaire?: string | null;
  notesInternes?: string | null;
};

const entreZones = (t: Trajet) => (t.zoneDepart && t.zoneArrivee ? TRAJETS_ZONES[[t.zoneDepart, t.zoneArrivee].sort().join("-")] : undefined);

/** Durée avec le client : saisie, sinon estimée d'après le type et les zones. */
export function dureeTrajet(t: Trajet) {
  if (t.dureeMinutes) return t.dureeMinutes;
  if (t.typeCourse === "disposition") return (t.heuresDisposition ?? 3) * 60;
  return entreZones(t)?.minutes ?? (t.typeCourse === "aeroport" ? 60 : 40);
}

/** Kilomètres avec le client. Mise à disposition : 20 km par heure, attentes comprises. */
export function kmTrajet(t: Trajet) {
  if (t.kilometres) return t.kilometres;
  if (t.typeCourse === "disposition") return (dureeTrajet(t) / 60) * 20;
  return entreZones(t)?.km ?? (t.typeCourse === "aeroport" ? 32 : 13);
}

/** Un aller-retour ou une mise à disposition ramène déjà le van : pas de retour à vide. */
function partRetour(t: Trajet, e: Electrique) {
  if (t.typeCourse === "disposition" || /aller[- ]retour/i.test(`${t.commentaire ?? ""} ${t.notesInternes ?? ""}`)) return 0;
  return (kmTrajet(t) <= TRAJET_COURT_KM ? e.retourCourtPourcent : e.retourLongPourcent) / 100;
}

export function estHiver(date: Date) {
  const mois = Number(ymdInZone(date).slice(5, 7));
  return mois >= 11 || mois <= 3;
}

const consoAu = (date: Date, e: Electrique) => e.consoKwh100 * (estHiver(date) ? 1 + e.surconsoHiverPourcent / 100 : 1);

/** Prix moyen du kWh payé, en centimes TTC. */
export const prixMoyenKwh = (e: Electrique) =>
  (e.prixBorneCents * e.partBornePourcent + e.prixDomicileCents * (100 - e.partBornePourcent)) / 100;

export const autonomieKm = (e: Electrique, date: Date) => Math.round((e.batterieKwh / consoAu(date, e)) * 100);

/** Énergie d'une course, retour à vide compris. */
export function energieCourse(t: Trajet, date: Date, e: Electrique) {
  const km = kmTrajet(t);
  const kmVide = km * partRetour(t, e);
  const kwh = ((km + kmVide) * consoAu(date, e)) / 100;
  const coutCents = Math.round(kwh * PERTES_RECHARGE * prixMoyenKwh(e));
  return { km, kmVide, kwh, coutCents, coutHtCents: Math.round(coutCents / TVA_ENERGIE) };
}

/** Temps d'arrêt pour reprendre `kwh` sur une borne rapide. */
export const minutesRecharge = (kwh: number, e: Electrique) => (kwh > 0 ? Math.ceil((kwh / e.puissanceKw) * 60) + e.rechargeFixeMinutes : 0);

export type Etape = {
  id: string;
  /** Instants en millisecondes. */
  debut: number;
  finCourse: number;
  finRetour: number;
  /** Le van est de nouveau prêt à partir. */
  finOccupation: number;
  rechargeMinutes: number;
  /** Recharge à prévoir pendant la course : elle dépasse l'autonomie disponible. */
  enRouteMinutes: number;
  /** Niveau de batterie, en %. */
  batterieApres: number;
  batteriePrete: number;
  /** Course précédente pas encore terminée (retour et recharge compris) au départ de celle-ci. */
  conflit: { avec: string; minutes: number } | null;
};

export type CoursePlanifiable = Trajet & { id: string; dateHeure: Date | string };

/**
 * Déroule les courses dans l'ordre et suit la batterie. Le van repart plein chaque matin.
 * Il recharge après une course si le niveau passe sous le seuil, ou si la suivante ne passerait pas.
 */
export function planifier(courses: CoursePlanifiable[], e: Electrique): Etape[] {
  const triees = courses
    .map((c) => ({ c, date: new Date(c.dateHeure) }))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map((x) => ({ ...x, jour: ymdInZone(x.date), kwh: energieCourse(x.c, x.date, e).kwh }));
  const pct = (kwh: number) => Math.round((kwh / e.batterieKwh) * 100);
  const cible = (e.batterieKwh * e.cibleRechargePourcent) / 100;
  const seuil = (e.batterieKwh * e.seuilRechargePourcent) / 100;
  const reserve = (e.batterieKwh * e.reservePourcent) / 100;

  const etapes: Etape[] = [];
  let niveau = e.batterieKwh;
  let occupe: { id: string; fin: number } | null = null;
  triees.forEach(({ c, date, jour, kwh }, i) => {
    if (i === 0 || triees[i - 1].jour !== jour) niveau = e.batterieKwh;
    const debut = date.getTime();
    const manque = Math.max(0, kwh + reserve - niveau);
    // un arrêt rend au plus « cible − réserve » ; au-delà, il en faut plusieurs
    const arrets = Math.ceil(manque / Math.max(1, cible - reserve));
    const enRouteMinutes = manque ? minutesRecharge(manque, e) + (arrets - 1) * e.rechargeFixeMinutes : 0;
    niveau = niveau + manque - kwh;
    const apres = niveau;

    const suivante = triees[i + 1];
    const tropJuste = suivante?.jour === jour && niveau - suivante.kwh < reserve;
    const recharge = niveau < cible && (niveau < seuil || tropJuste);
    const rechargeMinutes = recharge ? minutesRecharge(cible - niveau, e) : 0;
    if (recharge) niveau = cible;

    const duree = dureeTrajet(c);
    const finCourse = debut + (duree + enRouteMinutes) * 60000;
    const finRetour = finCourse + Math.round(duree * partRetour(c, e)) * 60000;
    const finOccupation = finRetour + rechargeMinutes * 60000;
    etapes.push({
      id: c.id,
      debut,
      finCourse,
      finRetour,
      finOccupation,
      rechargeMinutes,
      enRouteMinutes,
      batterieApres: pct(apres),
      batteriePrete: pct(niveau),
      conflit: occupe && occupe.fin > debut ? { avec: occupe.id, minutes: Math.ceil((occupe.fin - debut) / 60000) } : null,
    });
    if (!occupe || finOccupation > occupe.fin) occupe = { id: c.id, fin: finOccupation };
  });
  return etapes;
}

/** Une demande tient-elle dans le planning sans créer ni aggraver de chevauchement ? */
export function tientDansLePlanning(demande: Trajet & { dateHeure: Date }, courses: CoursePlanifiable[], e: Electrique) {
  const t = demande.dateHeure.getTime();
  const proches = courses.filter((c) => Math.abs(new Date(c.dateHeure).getTime() - t) < 2 * JOUR_MS);
  const avant = new Map(planifier(proches, e).map((x) => [x.id, x.conflit?.minutes ?? 0]));
  return planifier([...proches, { ...demande, id: "demande" }], e).every((x) => (x.conflit?.minutes ?? 0) <= (avant.get(x.id) ?? 0));
}

/** Énergie d'un véhicule rechargé seulement sur prise : les pleins se comptent en kWh. */
export const estElectrique = (energie: string | null | undefined) => energie === "Électrique";
