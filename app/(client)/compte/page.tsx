import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock, CreditCard, MapPin, Route, UserRound } from "lucide-react";
import { auth } from "@/auth";
import { CancelReservationButton } from "@/components/client/CancelReservationButton";
import { ProfileForm } from "@/components/client/ProfileForm";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { PaymentStatus, ReservationStatus } from "@/components/ui/StatusBadge";
import { formatDateLongue, formatHeure, formatJour, formatJourNum, formatMoisCourt } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { reservationsDuClient } from "@/lib/reservations";
import { formatEuros } from "@/lib/utils";
import { Card, EmptyState } from "@/src/aura/react";

export const metadata: Metadata = { title: "Mon compte", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const DELAI_ANNULATION_MS = 4 * 60 * 60 * 1000;

export default async function ComptePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion?callbackUrl=/compte");

  const [reservations, profile] = await Promise.all([
    reservationsDuClient(session.user.id),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { telephone: true, name: true, email: true },
    }),
  ]);
  const now = new Date();
  const aVenir = reservations
    .filter((reservation) => reservation.dateHeure >= now && reservation.statut !== "ANNULEE" && reservation.statut !== "TERMINEE")
    .sort((a, b) => a.dateHeure.getTime() - b.dateHeure.getTime());
  const passees = reservations
    .filter((reservation) => !aVenir.includes(reservation))
    .sort((a, b) => b.dateHeure.getTime() - a.dateHeure.getTime());
  const prochaine = aVenir[0];
  const totalPaye = reservations.reduce(
    (sum, reservation) =>
      sum + reservation.paiements.filter((paiement) => paiement.statut === "PAYE").reduce((total, paiement) => total + paiement.montant, 0),
    0,
  );

  return (
    <section className="site-section border-t-0">
      <div className="site-wrap">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Mon compte</p>
            <h1 className="display-title mt-2">{session.user.name ?? "Votre espace"}</h1>
            <p className="mt-2 text-sm muted">{session.user.email}</p>
          </div>
          <ButtonLink href="/reservation" size="sm">
            Nouvelle réservation
          </ButtonLink>
        </div>

        {prochaine ? (
          <Card variant="hero" className="mt-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="aura-hero__eyebrow">Prochain trajet</p>
                <p className="aura-hero__value mt-2">{formatHeure(prochaine.dateHeure)}</p>
                <p className="aura-hero__meta mt-1 first-letter:uppercase">{formatJour(prochaine.dateHeure)}</p>
              </div>
              <ReservationStatus statut={prochaine.statut} />
            </div>

            <p className="mt-5 font-display text-2xl font-semibold tracking-[-0.03em]">
              {prochaine.depart} → {prochaine.arrivee}
            </p>
            <p className="aura-hero__meta mt-2">
              {prochaine.nombrePassagers} passager{prochaine.nombrePassagers > 1 ? "s" : ""}
              {prochaine.numeroVol ? ` · vol ${prochaine.numeroVol}` : ""}
              {prochaine.siegeEnfant ? " · siège enfant" : ""}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/80">
                {prochaine.montantEstime ? formatEuros(prochaine.montantEstime) : "—"} au total
              </span>
              {prochaine.paiements[0] ? <PaymentStatus statut={prochaine.paiements[0].statut} /> : null}
              {prochaine.dateHeure.getTime() - now.getTime() >= DELAI_ANNULATION_MS ? (
                <CancelReservationButton
                  id={prochaine.id}
                  dateLabel={formatDateLongue(prochaine.dateHeure)}
                  route={`${prochaine.depart} → ${prochaine.arrivee}`}
                />
              ) : null}
            </div>
          </Card>
        ) : (
          <div className="mt-8 rounded-[22px] border border-line bg-surface">
            <EmptyState
              icon={<MapPin className="h-6 w-6" />}
              title="Aucun trajet à venir"
              description="Réservez votre prochaine course : le calendrier est mis à jour en temps réel."
              action={<ButtonLink href="/reservation" size="sm">Réserver un trajet</ButtonLink>}
            />
          </div>
        )}

        <dl className="mt-4 grid grid-cols-3 divide-x divide-line rounded-[22px] border border-line bg-surface">
          {[
            { label: "À venir", value: String(aVenir.length) },
            { label: "Trajets", value: String(reservations.length) },
            { label: "Réglé", value: formatEuros(totalPaye) },
          ].map((stat) => (
            <div key={stat.label} className="px-3 py-4 text-center sm:px-5">
              <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] muted">{stat.label}</dt>
              <dd className="mt-1 font-display text-2xl font-semibold tracking-[-0.04em] tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
          <div className="min-w-0">
            <section>
              <div className="flex items-center justify-between gap-3">
                <h2 className="display-sub">À venir</h2>
                <span className="text-xs muted">{aVenir.length} trajet{aVenir.length > 1 ? "s" : ""}</span>
              </div>
              {aVenir.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-line bg-surface p-5 text-sm muted">
                  Aucun trajet programmé. Vos prochaines réservations apparaîtront ici.
                </p>
              ) : (
                <ul className="mt-3 grid gap-2">
                  {aVenir.map((reservation) => (
                    <li key={reservation.id} className="rounded-[22px] border border-line bg-surface p-4 sm:p-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex gap-4">
                          <div className="grid w-14 shrink-0 place-items-center rounded-xl bg-accent-soft py-2 text-center text-accent-strong">
                            <span className="text-[10px] font-semibold uppercase tracking-[0.12em]">
                              {formatMoisCourt(reservation.dateHeure)}
                            </span>
                            <span className="font-display text-xl font-semibold leading-none">
                              {formatJourNum(reservation.dateHeure)}
                            </span>
                            <span className="mt-1 text-[10px] tabular-nums">{formatHeure(reservation.dateHeure)}</span>
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-paper">
                              {reservation.depart} → {reservation.arrivee}
                            </p>
                            <p className="mt-1 text-xs muted">
                              {reservation.nombrePassagers} pax
                              {reservation.numeroVol ? ` · vol ${reservation.numeroVol}` : ""}
                              {reservation.siegeEnfant ? " · siège enfant" : ""}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <ReservationStatus statut={reservation.statut} />
                              {reservation.paiements[0] ? <PaymentStatus statut={reservation.paiements[0].statut} /> : null}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                          <p className="text-sm font-semibold tabular-nums">
                            {reservation.montantEstime ? formatEuros(reservation.montantEstime) : "—"}
                          </p>
                          {reservation.dateHeure.getTime() - now.getTime() >= DELAI_ANNULATION_MS ? (
                            <CancelReservationButton
                              id={reservation.id}
                              dateLabel={formatDateLongue(reservation.dateHeure)}
                              route={`${reservation.depart} → ${reservation.arrivee}`}
                            />
                          ) : (
                            <span className="text-[11px] muted">Annulation fermée</span>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="mt-10">
              <div className="flex items-center justify-between gap-3">
                <h2 className="display-sub">Historique</h2>
                <Link href="/contact" className="text-xs muted underline decoration-line-strong underline-offset-4">
                  Une facture ?
                </Link>
              </div>
              {passees.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-line bg-surface p-5 text-sm muted">Pas encore d&apos;historique.</p>
              ) : (
                <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[22px] border border-line bg-surface">
                  {passees.map((reservation) => (
                    <li key={reservation.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-raised text-muted">
                          <Route className="h-4 w-4" aria-hidden />
                        </span>
                        <div>
                          <p className="text-sm font-semibold">
                            {reservation.depart} → {reservation.arrivee}
                          </p>
                          <p className="mt-0.5 text-xs muted">{formatDateLongue(reservation.dateHeure)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pl-12 sm:pl-0">
                        <ReservationStatus statut={reservation.statut} />
                        <span className="text-xs tabular-nums muted">
                          {reservation.montantEstime ? formatEuros(reservation.montantEstime) : "—"}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="grid gap-3">
            <Card>
              <div className="flex items-center gap-2">
                <UserRound className="h-4 w-4 text-accent" aria-hidden />
                <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Mes informations</h2>
              </div>
              <div className="mt-4">
                <ProfileForm
                  initialName={profile?.name ?? session.user.name ?? ""}
                  initialTelephone={profile?.telephone ?? ""}
                  email={profile?.email ?? session.user.email ?? ""}
                />
              </div>
              <p className="mt-3 text-[11px] leading-relaxed muted">
                Le téléphone permet de vous joindre en cas de retard ou de changement de point de rendez-vous.
              </p>
            </Card>

            <Card variant="soft">
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                <p className="text-xs leading-relaxed muted">
                  Besoin de modifier un trajet ? L&apos;annulation en ligne ferme 4 h avant. Pour un changement,
                  écrivez-moi sur WhatsApp.
                </p>
              </div>
              <div className="mt-3 grid gap-2">
                <ButtonLink href="/contact" variant="outline" size="sm" block>
                  Contacter
                </ButtonLink>
              </div>
            </Card>

            <Card variant="soft">
              <div className="flex items-start gap-2">
                <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                <p className="text-xs leading-relaxed muted">
                  Les paiements sont traités par Stripe. Marty VTC ne stocke aucune donnée bancaire.
                </p>
              </div>
            </Card>
          </aside>
        </div>
      </div>
    </section>
  );
}
