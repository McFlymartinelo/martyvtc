import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Enregistre comme encaissé le solde des courses visées et renvoie le nombre de paiements créés.
 * Les courses sont verrouillées avant le calcul : deux appels simultanés n'encaissent qu'une fois.
 */
export async function encaisserSoldes(where: Prisma.ReservationWhereInput, mode: string) {
  return prisma.$transaction(async (tx) => {
    const ids = (await tx.reservation.findMany({ where, select: { id: true } })).map((c) => c.id);
    if (!ids.length) return 0;
    await tx.$queryRaw`SELECT id FROM "Reservation" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
    // relues après le verrou : une course encaissée ou détachée entre-temps ne compte plus
    const courses = await tx.reservation.findMany({
      where: { AND: [where, { id: { in: ids } }] },
      select: { id: true, montantEstime: true, paiements: { where: { statut: "PAYE" }, select: { montant: true } } },
    });
    const data = courses
      .map((c) => ({ reservationId: c.id, montant: (c.montantEstime ?? 0) - c.paiements.reduce((s, p) => s + p.montant, 0), statut: "PAYE" as const, mode }))
      .filter((p) => p.montant > 0);
    if (data.length) await tx.paiement.createMany({ data });
    return data.length;
  });
}
