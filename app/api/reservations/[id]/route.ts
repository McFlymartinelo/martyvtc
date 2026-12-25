import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { annulerCheckoutEnAttente } from "@/lib/stripe";

const statuts = ["EN_ATTENTE", "CONFIRMEE", "TERMINEE", "ANNULEE"] as const;

const updateSchema = z.object({
  statut: z.enum(statuts),
});

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
  }

  try {
    const reservation = await prisma.reservation.update({
      where: { id: params.id },
      data: { statut: parsed.data.statut, acompteConserve: false },
    });
    if (parsed.data.statut === "ANNULEE") {
      await annulerCheckoutEnAttente(reservation.id);
    }
    return NextResponse.json({ reservation });
  } catch {
    return NextResponse.json({ error: "Réservation introuvable." }, { status: 404 });
  }
}

const DELAI_ANNULATION_MS = 4 * 60 * 60 * 1000;

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const reservation = await prisma.reservation.findUnique({ where: { id: params.id } });
  if (!reservation) {
    return NextResponse.json({ error: "Réservation introuvable." }, { status: 404 });
  }

  const isAdmin = session.user.role === "ADMIN";
  if (!isAdmin && reservation.userId !== session.user.id) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 403 });
  }

  if (reservation.statut === "ANNULEE") {
    return NextResponse.json({ error: "Cette réservation est déjà annulée." }, { status: 409 });
  }
  if (reservation.statut === "TERMINEE") {
    return NextResponse.json({ error: "Une course terminée ne peut plus être annulée." }, { status: 409 });
  }

  if (!isAdmin && reservation.dateHeure.getTime() - Date.now() < DELAI_ANNULATION_MS) {
    return NextResponse.json(
      { error: "L'annulation en ligne ferme 4 h avant la prise en charge. Contactez-moi directement." },
      { status: 409 },
    );
  }

  const updated = await prisma.reservation.update({
    where: { id: reservation.id },
    data: { statut: "ANNULEE" },
    select: { id: true, statut: true },
  });

  // Ferme un éventuel Checkout encore ouvert pour éviter qu'un client annule
  // puis paie quand même. Un paiement déjà encaissé reste à rembourser depuis
  // le dashboard Stripe.
  await annulerCheckoutEnAttente(reservation.id);

  return NextResponse.json({ reservation: updated });
}
