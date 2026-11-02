import { addMinutes, parseISO, startOfDay } from "date-fns";
import type { Prisma } from "@prisma/client";
import { heureMinuteParis, jourParisUtc, ymdInZone, zonedLocalToUtc } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

export function slotKey(date: Date, heureDebut: string) {
  return `${ymdInZone(date)}-${heureDebut}`;
}

export async function getDisponibilitesMois(annee: number, mois: number) {
  const debutJour = new Date(Date.UTC(annee, mois - 1, 1));
  const finJour = new Date(Date.UTC(annee, mois, 1));
  const debutInstant = zonedLocalToUtc(`${annee}-${String(mois).padStart(2, "0")}-01T00:00:00`);
  const finInstant = zonedLocalToUtc(
    mois === 12 ? `${annee + 1}-01-01T00:00:00` : `${annee}-${String(mois + 1).padStart(2, "0")}-01T00:00:00`,
  );

  const [creneaux, reservations] = await Promise.all([
    prisma.disponibilite.findMany({
      where: { date: { gte: debutJour, lt: finJour } },
      orderBy: [{ date: "asc" }, { heureDebut: "asc" }],
    }),
    prisma.reservation.findMany({
      where: {
        dateHeure: { gte: debutInstant, lt: finInstant },
        statut: { in: ["EN_ATTENTE", "CONFIRMEE"] },
      },
      select: { dateHeure: true },
    }),
  ]);

  const reserves = new Set(
    reservations.map((reservation) => `${ymdInZone(reservation.dateHeure)}T${heureMinuteParis(reservation.dateHeure)}`),
  );

  return creneaux.map((creneau) => {
    const jour = creneau.date.toISOString().slice(0, 10);
    const occupe = reserves.has(`${jour}T${creneau.heureDebut}`);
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

export async function creneauEstLibre(dateHeure: Date, tx: DbClient = prisma) {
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

  const existante = await tx.reservation.findFirst({
    where: {
      dateHeure,
      statut: { in: ["EN_ATTENTE", "CONFIRMEE"] },
    },
  });

  return !existante;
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
