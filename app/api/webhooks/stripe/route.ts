import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { formatDateLongue } from "@/lib/dates";
import { envoyerRecuPaiement } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook non configuré." }, { status: 500 });
  }

  const body = await request.text();
  const signature = headers().get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Signature manquante." }, { status: 400 });
  }

  const stripe = getStripe();
  let event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch {
    return NextResponse.json({ error: "Signature invalide." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const reservationId = session.metadata?.reservationId;
    if (!reservationId) {
      return NextResponse.json({ received: true });
    }

    const donnees = {
      statut: "PAYE" as const,
      stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : undefined,
    };
    const connu = await prisma.paiement.findUnique({ where: { stripeCheckoutId: session.id }, select: { statut: true } });
    // événement déjà traité (Stripe peut le renvoyer) : ne pas annuler un remboursement
    const nouveau = connu?.statut !== "PAYE" && connu?.statut !== "REMBOURSE";
    if (nouveau) {
      await prisma.paiement.upsert({
        where: { stripeCheckoutId: session.id },
        update: donnees,
        create: { ...donnees, reservationId, stripeCheckoutId: session.id, montant: session.amount_total ?? 0 },
      });
      // nouvel argent sur une course dont l'acompte était conservé : à examiner de nouveau
      await prisma.reservation.updateMany({ where: { id: reservationId, acompteConserve: true }, data: { acompteConserve: false } });
    }

    // un paiement tardif ne rouvre pas une course annulée ou terminée
    await prisma.reservation.updateMany({
      where: { id: reservationId, statut: "EN_ATTENTE" },
      data: { statut: "CONFIRMEE" },
    });
    const reservation = await prisma.reservation.findUniqueOrThrow({
      where: { id: reservationId },
      include: { user: true, paiements: true },
    });
    if (reservation.user.email) await envoyerRecuPaiement({
      to: reservation.user.email,
      nom: reservation.user.name ?? "client",
      depart: reservation.depart,
      arrivee: reservation.arrivee,
      dateLabel: formatDateLongue(reservation.dateHeure),
      annulee: reservation.statut === "ANNULEE",
      montantCents: session.amount_total ?? reservation.paiements.at(-1)?.montant ?? 0,
    });
  }

  if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    const checkoutId = event.data.object.id;
    await prisma.paiement.updateMany({
      where: { stripeCheckoutId: checkoutId },
      data: { statut: "ECHOUE" },
    });
  }

  if (event.type === "charge.refunded") {
    const charge = event.data.object;
    const paymentIntent = typeof charge.payment_intent === "string" ? charge.payment_intent : null;
    if (paymentIntent) {
      await prisma.paiement.updateMany({
        where: { stripePaymentIntentId: paymentIntent, statut: { not: "REMBOURSE" } },
        // remboursement partiel : le paiement reste actif pour ce qui n'a pas été rendu
        data:
          charge.refunded === false
            ? { montant: charge.amount - charge.amount_refunded }
            : { statut: "REMBOURSE", montant: charge.amount },
      });
    }
  }

  return NextResponse.json({ received: true });
}
