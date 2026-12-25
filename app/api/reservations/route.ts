import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { brand } from "@/config/brand";
import { formatDateLongue } from "@/lib/dates";
import { envoyerConfirmationReservation } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { creerReservation, ReservationError, toutesLesReservations } from "@/lib/reservations";
import { creerSessionCheckout } from "@/lib/stripe";
import { reservationSchema } from "@/lib/validations/reservation";

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const reservations = await toutesLesReservations();
  return NextResponse.json({ reservations });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Connectez-vous pour réserver." }, { status: 401 });
  }

  const limit = rateLimit(`reservation:${session.user.id}:${clientIp(request)}`, 8, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez dans quelques minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = reservationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 },
    );
  }

  try {
    const reservation = await creerReservation(session.user.id, parsed.data);
    const dateLabel = formatDateLongue(reservation.dateHeure);

    if (brand.paiementAvantCourse && process.env.STRIPE_SECRET_KEY) {
      try {
        const checkout = await creerSessionCheckout(
          reservation.id,
          session.user.email ?? reservation.user.email,
        );
        if (!checkout.url) {
          throw new Error("Stripe n'a pas renvoyé d'URL de paiement.");
        }
        return NextResponse.json({ reservationId: reservation.id, checkoutUrl: checkout.url });
      } catch (paymentError) {
        console.error("[reservation] paiement indisponible", paymentError);
        await prisma.reservation.update({
          where: { id: reservation.id },
          data: { statut: "ANNULEE" },
        });
        return NextResponse.json(
          { error: "Le paiement est momentanément indisponible. Aucun débit n'a été effectué, réessayez." },
          { status: 502 },
        );
      }
    }

    if (reservation.user.email) await envoyerConfirmationReservation({
      to: reservation.user.email,
      nom: reservation.user.name ?? "client",
      depart: reservation.depart,
      arrivee: reservation.arrivee,
      dateLabel,
      statut: "en attente de confirmation",
    });

    return NextResponse.json({
      reservationId: reservation.id,
      redirectUrl: `/reservation/confirmation?id=${reservation.id}`,
    });
  } catch (error) {
    if (error instanceof ReservationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error(error);
    return NextResponse.json({ error: "Erreur lors de la réservation." }, { status: 500 });
  }
}
