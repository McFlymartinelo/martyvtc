import { addMinutes, parseISO, startOfDay } from "date-fns";
import type { Prisma } from "@prisma/client";
import { heureMinuteParis, jourParisUtc, ymdInZone, zonedLocalToUtc } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { chargerReglages } from "@/lib/reglages";
import { tientDansLePlanning, type Electrique, type Trajet } from "@/lib/vehicule-electrique";

type DbClient = Prisma.TransactionClient | typeof prisma;

export function slotKey(date: Date, heureDebut: string) {
  return `${ymdInZone(date)}-${heureDebut}`;
}

/** Ce qu'il faut savoir d'une course pour calculer le temps d'occupation du van. */
const champsPlanning = {
  id: true,
  dateHeure: true,
  typeCourse: true,
  zoneDepart: true,
  zoneArrivee: true,
  kilometres: true,
  dureeMinutes: true,
  heuresDisposition: true,
  commentaire: true,
  notesInternes: true,
} satisfies Prisma.ReservationSelect;

const JOURS_VOISINS_MS = 2 * 864e5;

/** Sans précision du client, on suppose la course la plus courte. */
const TRAJET_MINIMAL: Trajet = { typeCourse: "ville", zoneDepart: "paris", zoneArrivee: "paris" };

/**
 * Créneaux du mois. Un créneau est occupé si `trajet` ne tient pas entre les courses
 * déjà prises, retour à vide et recharge du van compris.
 */
export async function getDisponibilitesMois(annee: number, mois: number, trajet: Trajet = TRAJET_MINIMAL) {
  const debutJour = new Date(Date.UTC(annee, mois - 1, 1));
  const finJour = new Date(Date.UTC(annee, mois, 1));
  const debutInstant = zonedLocalToUtc(`${annee}-${String(mois).padStart(2, "0")}-01T00:00:00`);
  const finInstant = zonedLocalToUtc(
    mois === 12 ? `${annee + 1}-01-01T00:00:00` : `${annee}-${String(mois + 1).padStart(2, "0")}-01T00:00:00`,
  );

  const [creneaux, reservations, { electrique }] = await Promise.all([
    prisma.disponibilite.findMany({
      where: { date: { gte: debutJour, lt: finJour } },
      orderBy: [{ date: "asc" }, { heureDebut: "asc" }],
    }),
    prisma.reservation.findMany({
      where: {
        dateHeure: { gte: new Date(debutInstant.getTime() - JOURS_VOISINS_MS), lt: new Date(finInstant.getTime() + JOURS_VOISINS_MS) },
        statut: { in: ["EN_ATTENTE", "CONFIRMEE"] },
      },
      select: champsPlanning,
    }),
    chargerReglages(),
  ]);

  return creneaux.map((creneau) => {
    const jour = creneau.date.toISOString().slice(0, 10);
    const dateHeure = zonedLocalToUtc(`${jour}T${creneau.heureDebut}:00`);
    const occupe = !tientDansLePlanning({ ...trajet, dateHeure }, reservations, electrique);
    return {
      id: creneau.id,
      date: jour,
      heureDebut: creneau.heureDebut,
      heureFin: creneau.heureFin,
      estDisponible: creneau.estDisponible && !occupe,
      occupe,
    };
  });
}

export async function creneauEstLibre(dateHeure: Date, trajet: Trajet, electrique: Electrique, tx: DbClient = prisma) {
  const jour = jourParisUtc(dateHeure);
  const heure = heureMinuteParis(dateHeure);

  const creneau = await tx.disponibilite.findFirst({
    where: {
      date: jour,
      heureDebut: heure,
      estDisponible: true,
    },
  });

  if (!creneau) return false;

  const voisines = await tx.reservation.findMany({
    where: {
      dateHeure: { gt: new Date(dateHeure.getTime() - JOURS_VOISINS_MS), lt: new Date(dateHeure.getTime() + JOURS_VOISINS_MS) },
      statut: { in: ["EN_ATTENTE", "CONFIRMEE"] },
    },
    select: champsPlanning,
  });

  return tientDansLePlanning({ ...trajet, dateHeure }, voisines, electrique);
}

export async function getApercuDisponibilites(jours = 14) {
  const debut = startOfDay(new Date());
  const fin = addMinutes(debut, jours * 24 * 60);

  return getDisponibilitesMois(debut.getFullYear(), debut.getMonth() + 1).then((all) =>
    all.filter((creneau) => {
      const date = parseISO(`${creneau.date}T${creneau.heureDebut}:00`);
      return date >= debut && date < fin && creneau.estDisponible;
    }),
  );
}
