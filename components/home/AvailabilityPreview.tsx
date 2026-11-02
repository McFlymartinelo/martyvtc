import Link from "next/link";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { ArrowRight, CalendarDays, Clock } from "lucide-react";
import { EmptyState } from "@/src/aura/react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { zonedLocalToUtc } from "@/lib/dates";
import { getDisponibilitesMois } from "@/lib/disponibilites";

export async function AvailabilityPreview() {
  const now = new Date();
  let creneaux: Awaited<ReturnType<typeof getDisponibilitesMois>> = [];
  try {
    creneaux = (await getDisponibilitesMois(now.getFullYear(), now.getMonth() + 1))
      .filter((creneau) => creneau.estDisponible)
      .filter((creneau) => zonedLocalToUtc(`${creneau.date}T${creneau.heureDebut}:00`) >= now)
      .slice(0, 6);
  } catch {
    creneaux = [];
  }

  return (
    <section className="site-section">
      <div className="site-wrap">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Agenda</p>
            <h2 className="display-title mt-3">Prochains créneaux</h2>
            <p className="lead mt-4 max-w-xl">
              Le calendrier est mis à jour en direct. Choisissez un créneau, le reste prend deux minutes.
            </p>
          </div>
          <ButtonLink href="/reservation" variant="outline">
            Voir le calendrier <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>

        <div className="mt-8">
          {creneaux.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="h-6 w-6" />}
              title="Aucun créneau ouvert"
              description="Le calendrier s'ouvre généralement sous 48 h. Écrivez-moi sur WhatsApp pour une demande urgente."
              action={<ButtonLink href="/contact" variant="outline" size="sm">Me contacter</ButtonLink>}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {creneaux.map((creneau) => {
                const date = parseISO(creneau.date);
                return (
                  <Link
                    key={`${creneau.date}-${creneau.heureDebut}`}
                    href={`/reservation?slot=${encodeURIComponent(`${creneau.date}T${creneau.heureDebut}:00`)}`}
                    className="group rounded-[22px] border border-line bg-surface p-5 transition-colors hover:border-line-strong"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] muted">
                          {format(date, "EEEE d MMMM", { locale: fr })}
                        </p>
                        <p className="mt-2 font-display text-3xl font-semibold tracking-[-0.04em] aura-num">
                          {creneau.heureDebut}
                          <span className="mx-1 text-lg muted">–</span>
                          {creneau.heureFin}
                        </p>
                      </div>
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent-strong">
                        <Clock className="h-4 w-4" aria-hidden />
                      </span>
                    </div>
                    <p className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent-strong">
                      Réserver <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
