import { StatutPaiement, StatutReservation } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { addCalendarMonths, jourParisUtc, startOfParisDay, ymdInZone } from "@/lib/dates";

const courseInclude = {
  user: { select: { id: true, name: true, email: true, telephone: true } },
  paiements: { orderBy: { createdAt: "desc" as const } },
} as const;

const ACTIVES: StatutReservation[] = [StatutReservation.EN_ATTENTE, StatutReservation.CONFIRMEE];

export type DashboardCourse = Awaited<ReturnType<typeof getAdminDashboard>>["coursesDuJour"][number];

export async function getAdminDashboard() {
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const todayStart = startOfParisDay(now);
  const tomorrowStart = new Date(todayStart.getTime() + dayMs);
  const weekEnd = new Date(todayStart.getTime() + 7 * dayMs);
  const monthStart = addCalendarMonths(now, 0);
  const nextMonthStart = addCalendarMonths(now, 1);
  const sixMonthsStart = addCalendarMonths(now, -5);
  const jourDebut = jourParisUtc(now);
  const jourFinSemaine = jourParisUtc(new Date(now.getTime() + 7 * dayMs));

  const [
    coursesDuJour,
    prochaine,
    enAttente,
    enAttenteCount,
    aVenir,
    paiementsEchoues,
    reservationsMois,
    historique,
    clientsCount,
    creneauxOuverts,
    creneauxOccupes,
  ] = await Promise.all([
    prisma.reservation.findMany({
      where: { dateHeure: { gte: todayStart, lt: tomorrowStart }, statut: { not: StatutReservation.ANNULEE } },
      include: courseInclude,
      orderBy: { dateHeure: "asc" },
    }),
    prisma.reservation.findFirst({
      where: { dateHeure: { gte: now }, statut: { in: ACTIVES } },
      include: courseInclude,
      orderBy: { dateHeure: "asc" },
    }),
    prisma.reservation.findMany({
      where: { statut: StatutReservation.EN_ATTENTE, dateHeure: { gte: now } },
      include: courseInclude,
      orderBy: { dateHeure: "asc" },
      take: 8,
    }),
    prisma.reservation.count({
      where: { statut: StatutReservation.EN_ATTENTE, dateHeure: { gte: now } },
    }),
    prisma.reservation.findMany({
      where: { dateHeure: { gte: tomorrowStart, lt: weekEnd }, statut: { in: ACTIVES } },
      include: courseInclude,
      orderBy: { dateHeure: "asc" },
    }),
    prisma.reservation.findMany({
      where: {
        statut: { not: StatutReservation.ANNULEE },
        paiements: { some: { statut: StatutPaiement.ECHOUE } },
      },
      include: courseInclude,
      orderBy: { dateHeure: "asc" },
      take: 6,
    }),
    prisma.reservation.findMany({
      where: { dateHeure: { gte: monthStart, lt: nextMonthStart } },
      include: { paiements: true },
    }),
    prisma.reservation.findMany({
      where: { dateHeure: { gte: sixMonthsStart, lt: nextMonthStart }, statut: { not: StatutReservation.ANNULEE } },
      include: { paiements: true },
    }),
    prisma.user.count({ where: { role: "CLIENT" } }),
    prisma.disponibilite.count({
      where: { date: { gte: jourDebut, lt: jourFinSemaine }, estDisponible: true },
    }),
    prisma.reservation.count({
      where: { dateHeure: { gte: todayStart, lt: weekEnd }, statut: { in: ACTIVES } },
    }),
  ]);

  const horsAnnulees = reservationsMois.filter((r) => r.statut !== StatutReservation.ANNULEE);
  const encaisseMois = horsAnnulees.reduce((sum, r) => sum + montantPaye(r.paiements), 0);
  const pipelineMois = horsAnnulees.reduce((sum, r) => sum + (r.montantEstime ?? 0), 0);
  const aEncaisser = Math.max(0, pipelineMois - encaisseMois);
  const coursesConfirmees = horsAnnulees.filter((r) => r.statut === StatutReservation.CONFIRMEE || r.statut === StatutReservation.TERMINEE).length;
  const annulationsMois = reservationsMois.filter((r) => r.statut === StatutReservation.ANNULEE).length;

  const parType: Record<string, number> = { ville: 0, aeroport: 0, disposition: 0 };
  for (const r of horsAnnulees) {
    const key = r.typeCourse in parType ? r.typeCourse : "ville";
    parType[key] += 1;
  }

  const caParMois = construireCaMensuel(historique, sixMonthsStart, 6);

  return {
    now,
    kpis: {
      coursesDuJour: coursesDuJour.length,
      enAttente: enAttenteCount,
      encaisseMois,
      pipelineMois,
      aEncaisser,
      clientsCount,
      occupation:
        creneauxOuverts === 0
          ? 0
          : Math.min(100, Math.round((creneauxOccupes / creneauxOuverts) * 100)),
      creneauxOccupes,
      creneauxOuverts,
      coursesConfirmees,
      annulationsMois,
      aVenir7j: aVenir.length + coursesDuJour.filter((r) => ACTIVES.includes(r.statut)).length,
    },
    coursesDuJour,
    prochaine,
    enAttente,
    aVenir,
    paiementsEchoues,
    parType,
    caParMois,
  };
}

export function montantPaye(paiements: { montant: number; statut: string }[]) {
  return paiements.filter((p) => p.statut === StatutPaiement.PAYE).reduce((sum, p) => sum + p.montant, 0);
}

function construireCaMensuel(
  reservations: { dateHeure: Date; montantEstime: number | null; paiements: { montant: number; statut: string }[] }[],
  from: Date,
  months: number,
) {
  const buckets = Array.from({ length: months }, (_, i) => {
    const start = addCalendarMonths(from, i);
    return { key: ymdInZone(start).slice(0, 7), start, encaisse: 0, estime: 0 };
  });
  const index = new Map(buckets.map((b) => [b.key, b]));

  for (const r of reservations) {
    const bucket = index.get(ymdInZone(r.dateHeure).slice(0, 7));
    if (!bucket) continue;
    bucket.estime += r.montantEstime ?? 0;
    bucket.encaisse += montantPaye(r.paiements);
  }

  return buckets;
}
