import { Prisma, StatutReservation } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { creneauEstLibre } from "@/lib/disponibilites";
import { parseDateHeureParis } from "@/lib/dates";
import { estimerDevis, type TypeCourse } from "@/lib/quote";
import { chargerReglages } from "@/lib/reglages";
import type { ZoneId } from "@/config/tarifs";
import type { ReservationInput } from "@/lib/validations/reservation";

export class ReservationError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export async function creerReservation(userId: string, input: ReservationInput) {
  const dateHeure = parseDateHeureParis(input.dateHeure);

  if (Number.isNaN(dateHeure.getTime())) {
    throw new ReservationError("Date et heure invalides.");
  }
  if (dateHeure.getTime() < Date.now()) {
    throw new ReservationError("Impossible de réserver dans le passé.");
  }

  const { tarifs, electrique } = await chargerReglages();
  const devis = estimerDevis({
    typeCourse: input.typeCourse,
    zoneDepart: input.zoneDepart as ZoneId,
    zoneArrivee: input.zoneArrivee as ZoneId,
    dateHeure,
    heuresDisposition: input.heuresDisposition,
    siegeEnfant: input.siegeEnfant,
  }, tarifs);

  try {
    return await prisma.$transaction(
      async (tx) => {
        const libre = await creneauEstLibre(dateHeure, input, electrique, tx);
        if (!libre) {
          throw new ReservationError("Ce créneau n'est plus disponible.", 409);
        }

        return tx.reservation.create({
          data: {
            userId,
            depart: input.depart,
            arrivee: input.arrivee,
            dateHeure,
            nombrePassagers: input.nombrePassagers,
            commentaire: input.commentaire || null,
            typeCourse: input.typeCourse,
            zoneDepart: input.zoneDepart,
            zoneArrivee: input.zoneArrivee,
            // On stocke le prix TOTAL du trajet ; l'acompte est calculé au paiement.
            montantEstime: devis.totalCents,
            numeroVol: input.numeroVol || null,
            terminal: input.terminal || null,
            heureAtterrissage: input.heureAtterrissage || null,
            attenteApresVol: Boolean(input.attenteApresVol),
            siegeEnfant: Boolean(input.siegeEnfant),
            heuresDisposition: input.typeCourse === "disposition" ? input.heuresDisposition ?? 3 : null,
            pourAutrui: Boolean(input.pourAutrui),
            passagerNom: input.pourAutrui ? input.passagerNom || null : null,
            passagerTelephone: input.pourAutrui ? input.passagerTelephone || null : null,
            statut: StatutReservation.EN_ATTENTE,
          },
          include: { user: true },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    if (error instanceof ReservationError) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      throw new ReservationError("Ce créneau vient d'être réservé. Choisissez-en un autre.", 409);
    }
    throw error;
  }
}

export async function reservationsDuClient(userId: string) {
  return prisma.reservation.findMany({
    where: { userId },
    include: { paiements: { orderBy: { createdAt: "desc" } } },
    orderBy: { dateHeure: "desc" },
  });
}

export async function toutesLesReservations() {
  return prisma.reservation.findMany({
    include: {
      user: { select: { id: true, name: true, email: true, telephone: true } },
      paiements: { orderBy: { createdAt: "desc" } },
    },
    orderBy: { dateHeure: "asc" },
  });
}

export async function mettreAJourStatut(id: string, statut: StatutReservation) {
  return prisma.reservation.update({ where: { id }, data: { statut } });
}

export type { TypeCourse };
