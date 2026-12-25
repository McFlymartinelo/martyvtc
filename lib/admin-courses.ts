import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ClientMini, CourseDTO } from "@/lib/admin-courses-shared";
import { referenceFacture } from "@/lib/factures-shared";

export type { ClientMini, CourseDTO };

const include = {
  user: { select: { id: true, name: true, email: true, telephone: true, societe: true, notesClient: true } },
  paiements: { select: { montant: true, statut: true, mode: true } },
  facture: { select: { id: true, type: true, annee: true, sequence: true } },
} satisfies Prisma.ReservationInclude;

type Row = Prisma.ReservationGetPayload<{ include: typeof include }>;

function toDTO(r: Row): CourseDTO {
  const payes = r.paiements.filter((p) => p.statut === "PAYE");
  return {
    id: r.id,
    numero: r.numero,
    dateHeure: r.dateHeure.toISOString(),
    depart: r.depart,
    arrivee: r.arrivee,
    typeCourse: r.typeCourse,
    zoneDepart: r.zoneDepart,
    zoneArrivee: r.zoneArrivee,
    statut: r.statut,
    montant: r.montantEstime,
    paye: payes.reduce((s, p) => s + p.montant, 0),
    acompteConserve: r.acompteConserve,
    modesPaiement: Array.from(new Set(payes.map((p) => p.mode))),
    kilometres: r.kilometres,
    dureeMinutes: r.dureeMinutes,
    nombrePassagers: r.nombrePassagers,
    nombreBagages: r.nombreBagages,
    numeroVol: r.numeroVol,
    terminal: r.terminal,
    siegeEnfant: r.siegeEnfant,
    heuresDisposition: r.heuresDisposition,
    commentaire: r.commentaire,
    notesInternes: r.notesInternes,
    source: r.source,
    passagerNom: r.passagerNom,
    passagerTelephone: r.passagerTelephone,
    client: r.user,
    facture: r.facture ? { id: r.facture.id, reference: referenceFacture(r.facture.type, r.facture.annee, r.facture.sequence) } : null,
  };
}

export async function chargerCourses(where: Prisma.ReservationWhereInput = {}) {
  const rows = await prisma.reservation.findMany({ where, include, orderBy: { dateHeure: "asc" } });
  return rows.map(toDTO);
}

export async function chargerClientsMini(): Promise<ClientMini[]> {
  return prisma.user.findMany({
    where: { role: "CLIENT" },
    select: { id: true, name: true, email: true, telephone: true, societe: true, notesClient: true },
    orderBy: { name: "asc" },
  });
}

