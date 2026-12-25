import Stripe from "stripe";
import { brand } from "@/config/brand";
import { tarifs } from "@/config/tarifs";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/utils";

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY manquante.");
  }
  return new Stripe(key);
}

/**
 * Ferme un Checkout encore ouvert et marque le paiement en attente comme échoué.
 * À appeler dès qu'une réservation passe en ANNULEE.
 */
export async function annulerCheckoutEnAttente(reservationId: string) {
  const enAttente = await prisma.paiement.findFirst({
    where: { reservationId, statut: "EN_ATTENTE" },
    orderBy: { createdAt: "desc" },
  });
  if (!enAttente) return;

  if (enAttente.stripeCheckoutId && process.env.STRIPE_SECRET_KEY) {
    try {
      await getStripe().checkout.sessions.expire(enAttente.stripeCheckoutId);
    } catch {
      /* session déjà expirée ou complétée */
    }
  }

  await prisma.paiement.update({
    where: { id: enAttente.id },
    data: { statut: "ECHOUE" },
  });
}

export async function creerSessionCheckout(reservationId: string, email: string | null) {
  const stripe = getStripe();
  const reservation = await prisma.reservation.findUniqueOrThrow({
    where: { id: reservationId },
  });

  if (reservation.statut === "ANNULEE") {
    throw new Error("Cette réservation est annulée.");
  }

  // Réutilise une session Checkout encore ouverte (double clic, retour arrière).
  const existant = await prisma.paiement.findFirst({
    where: {
      reservationId,
      statut: "EN_ATTENTE",
      stripeCheckoutId: { not: null },
    },
    orderBy: { createdAt: "desc" },
  });
  if (existant?.stripeCheckoutId) {
    try {
      const session = await stripe.checkout.sessions.retrieve(existant.stripeCheckoutId);
      if (session.status === "open" && session.url) return session;
    } catch {
      /* session expirée ou introuvable : on en crée une nouvelle */
    }
  }

  const total = reservation.montantEstime ?? 0;
  const montant =
    brand.acomptePourcent >= 100
      ? total
      : Math.max(50, Math.round((total * brand.acomptePourcent) / 100));

  const label =
    brand.acomptePourcent < 100
      ? `Acompte ${brand.acomptePourcent} % — ${brand.name}`
      : `Course ${brand.name}`;

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: email ?? undefined,
    locale: "fr",
    success_url: `${siteUrl()}/paiement/succes?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl()}/paiement/annule?reservation=${reservationId}`,
    metadata: { reservationId, userId: reservation.userId },
    payment_intent_data: { metadata: { reservationId } },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: tarifs.devise.toLowerCase(),
          unit_amount: montant,
          product_data: {
            name: label,
            description: `${reservation.depart} → ${reservation.arrivee}`,
          },
        },
      },
    ],
  });

  await prisma.paiement.create({
    data: {
      reservationId,
      stripeCheckoutId: session.id,
      stripePaymentIntentId:
        typeof session.payment_intent === "string" ? session.payment_intent : null,
      montant,
      statut: "EN_ATTENTE",
    },
  });

  return session;
}
