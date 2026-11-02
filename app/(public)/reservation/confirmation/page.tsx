import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, CreditCard, Mail, MapPin } from "lucide-react";
import { auth } from "@/auth";
import { SuccessCheck } from "@/components/reservation/SuccessCheck";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Alert } from "@/components/ui/Alert";
import { formatDateLongue } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { formatEuros } from "@/lib/utils";
import { Card } from "@/src/aura/react";

export const metadata: Metadata = { title: "Réservation confirmée", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: { id?: string; paiement?: string };
}) {
  const session = await auth();
  if (!searchParams.id || !session?.user) notFound();

  const reservation = await prisma.reservation.findFirst({
    where: { id: searchParams.id, userId: session.user.id },
    include: { paiements: true },
  });
  if (!reservation) notFound();

  const acompte = reservation.paiements.find(
    (paiement) => paiement.statut === "PAYE" || paiement.statut === "EN_ATTENTE",
  );
  const paiementIndisponible = searchParams.paiement === "indisponible";

  return (
    <section className="site-section border-t-0">
      <div className="site-wrap max-w-2xl">
        <div className="text-center">
          <SuccessCheck />
          <p className="eyebrow mt-6 justify-center">Réservation</p>
          <h1 className="display-title mt-2">C&apos;est noté.</h1>
          <p className="lead mx-auto mt-3 max-w-lg">
            Votre trajet est enregistré. Vous recevez un e-mail de confirmation avec le récapitulatif.
          </p>
        </div>

        {paiementIndisponible ? (
          <Alert tone="warn" className="mt-6">
            Le paiement en ligne est momentanément indisponible. Aucun débit n&apos;a été effectué : contactez-moi
            pour régler l&apos;acompte et confirmer le trajet.
          </Alert>
        ) : null}

        <Card className="mt-6">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] muted">
                <MapPin className="h-3.5 w-3.5" /> Trajet
              </dt>
              <dd className="mt-1 font-medium">
                {reservation.depart} → {reservation.arrivee}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] muted">
                <CalendarDays className="h-3.5 w-3.5" /> Quand
              </dt>
              <dd className="mt-1 font-medium first-letter:uppercase">{formatDateLongue(reservation.dateHeure)}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] muted">
                <CreditCard className="h-3.5 w-3.5" /> Montant
              </dt>
              <dd className="mt-1 font-medium">
                {reservation.montantEstime ? formatEuros(reservation.montantEstime) : "—"}
                {acompte ? (
                  <span className="ml-2 text-xs muted">acompte {formatEuros(acompte.montant)}</span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] muted">
                <Mail className="h-3.5 w-3.5" /> Statut
              </dt>
              <dd className="mt-1 font-medium">
                {reservation.statut === "CONFIRMEE" ? "Confirmée" : "En attente de confirmation"}
              </dd>
            </div>
          </dl>

          {reservation.numeroVol ? (
            <p className="mt-4 border-t border-line pt-4 text-sm muted">
              Vol {reservation.numeroVol}
              {reservation.terminal ? ` · Terminal ${reservation.terminal}` : ""}
              {reservation.heureAtterrissage ? ` · atterrissage ${reservation.heureAtterrissage}` : ""}
            </p>
          ) : null}
        </Card>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <ButtonLink href="/compte" block>
            Voir mes réservations
          </ButtonLink>
          <ButtonLink href="/contact" variant="outline" block>
            Me contacter
          </ButtonLink>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed muted">
          Un changement ? <Link href="/contact" className="link-accent">Écrivez-moi</Link> au plus tôt. Annulation
          gratuite jusqu&apos;à 4 h avant la prise en charge.
        </p>
      </div>
    </section>
  );
}
