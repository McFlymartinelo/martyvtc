import type { Metadata } from "next";
import { CreditCard } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Card } from "@/src/aura/react";

export const metadata: Metadata = { title: "Paiement annulé", robots: { index: false, follow: false } };

export default function PaiementAnnulePage() {
  return (
    <section className="site-section border-t-0">
      <div className="site-wrap max-w-xl text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-surface-raised text-muted">
          <CreditCard className="h-6 w-6" aria-hidden />
        </span>
        <p className="eyebrow mt-6 justify-center">Paiement</p>
        <h1 className="display-title mt-2">Paiement interrompu.</h1>
        <p className="lead mx-auto mt-3 max-w-md">
          Aucun débit n&apos;a été effectué. Votre réservation n&apos;est pas confirmée, mais vous pouvez reprendre
          quand vous voulez.
        </p>
        <Card className="mt-6 text-sm muted">
          Si le problème persiste, contactez-moi : je peux confirmer le trajet et organiser un autre moyen de
          paiement.
        </Card>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <ButtonLink href="/reservation">Reprendre la réservation</ButtonLink>
          <ButtonLink href="/contact" variant="outline">
            Me contacter
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
