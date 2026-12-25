import type { Metadata } from "next";
import { SuccessCheck } from "@/components/reservation/SuccessCheck";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { formatDateLongue } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { formatEuros } from "@/lib/utils";
import { Card } from "@/src/aura/react";

export const metadata: Metadata = { title: "Paiement reçu", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PaiementSuccesPage({
  searchParams,
}: {
  searchParams: { session_id?: string };
}) {
  const paiement = searchParams.session_id
    ? await prisma.paiement.findUnique({
        where: { stripeCheckoutId: searchParams.session_id },
        include: { reservation: true },
      })
    : null;

  return (
    <section className="site-section border-t-0">
      <div className="site-wrap max-w-2xl">
        <div className="text-center">
          <SuccessCheck />
          <p className="eyebrow mt-6 justify-center">Paiement</p>
          <h1 className="display-title mt-2">Paiement reçu.</h1>
          <p className="lead mx-auto mt-3 max-w-lg">
            {paiement?.reservation.statut === "ANNULEE"
              ? "Cette course avait été annulée entre-temps. Contactez-moi pour le remboursement."
              : "Votre trajet est confirmé. Un reçu vous a été envoyé par e-mail."}
          </p>
        </div>

        {paiement ? (
          <Card className="mt-6">
            <p className="font-display text-3xl font-semibold tracking-[-0.04em] tabular-nums">
              {formatEuros(paiement.montant)}
            </p>
            <p className="mt-2 font-medium">
              {paiement.reservation.depart} → {paiement.reservation.arrivee}
            </p>
            <p className="mt-1 text-sm first-letter:uppercase muted">{formatDateLongue(paiement.reservation.dateHeure)}</p>
            <p className="mt-4 border-t border-line pt-4 text-xs muted">
              Le solde du trajet se règle directement au chauffeur à la fin de la course.
            </p>
          </Card>
        ) : (
          <Card className="mt-6 text-sm muted">
            Le paiement est en cours de traitement. Le reçu arrivera par e-mail dès validation par Stripe.
          </Card>
        )}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <ButtonLink href="/compte" block>
            Mon compte
          </ButtonLink>
          <ButtonLink href="/reservation" variant="outline" block>
            Réserver un autre trajet
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
