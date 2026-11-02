import Link from "next/link";
import { AlertTriangle, ArrowUpRight, CalendarPlus, Phone, Plane } from "lucide-react";
import { Card, EmptyState, Stat } from "@/src/aura/react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { ReservationStatus } from "@/components/ui/StatusBadge";
import { formatDateCourte, formatHeure, formatJour, formatJourMoisCourt, formatMoisCourt } from "@/lib/dates";
import { montantPaye, type getAdminDashboard } from "@/lib/admin-dashboard";
import { statutPaiementLabels, typeCourseLabels } from "@/lib/labels";
import { formatEuros } from "@/lib/utils";
import { whatsappDigits } from "@/lib/whatsapp";

type Dashboard = Awaited<ReturnType<typeof getAdminDashboard>>;
type Course = Dashboard["coursesDuJour"][number];

export function AdminDashboard({ data, prenom }: { data: Dashboard; prenom: string }) {
  const { kpis } = data;
  const maxType = Math.max(1, ...Object.values(data.parType));
  const maxCa = Math.max(1, ...data.caParMois.map((mois) => Math.max(mois.encaisse, mois.estime)));

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Tableau de bord</p>
          <h1 className="display-title mt-2">Bonjour, {prenom}.</h1>
          <p className="mt-2 text-sm first-letter:uppercase muted">{formatJour(data.now)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/admin/calendrier" variant="outline" size="sm" icon={<CalendarPlus className="h-4 w-4" />}>
            Ouvrir des créneaux
          </ButtonLink>
          <ButtonLink href="/admin/reservations" size="sm">
            Toutes les réservations <ArrowUpRight className="h-4 w-4" />
          </ButtonLink>
        </div>
      </div>

      {data.prochaine ? (
        <Card variant="hero" className="mt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="aura-hero__eyebrow">Prochaine course</p>
              <p className="aura-hero__value mt-2">{formatHeure(data.prochaine.dateHeure)}</p>
              <p className="aura-hero__meta mt-1 first-letter:uppercase">{formatJourMoisCourt(data.prochaine.dateHeure)}</p>
            </div>
            <ReservationStatus statut={data.prochaine.statut} />
          </div>
          <h2 className="mt-5 font-display text-3xl font-semibold tracking-[-0.03em]">
            {data.prochaine.depart} → {data.prochaine.arrivee}
          </h2>
          <p className="aura-hero__meta mt-2">
            {clientLabel(data.prochaine)} · {data.prochaine.nombrePassagers} pax ·{" "}
            {typeCourseLabels[data.prochaine.typeCourse] ?? data.prochaine.typeCourse}
            {data.prochaine.numeroVol ? ` · vol ${data.prochaine.numeroVol}` : ""}
            {data.prochaine.siegeEnfant ? " · siège enfant" : ""}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {telephoneDe(data.prochaine) ? (
              <>
                <a href={`tel:${telephoneDe(data.prochaine)}`} className="aura-btn aura-btn--outline aura-btn--sm">
                  <Phone className="h-4 w-4" /> Appeler
                </a>
                <a
                  href={`https://wa.me/${whatsappDigits(telephoneDe(data.prochaine) ?? "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="aura-btn aura-btn--outline aura-btn--sm"
                >
                  WhatsApp
                </a>
              </>
            ) : null}
            <Link href="/admin/reservations" className="aura-btn aura-btn--primary aura-btn--sm">
              Gérer <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </Card>
      ) : (
        <Card className="mt-6">
          <EmptyState
            icon={<CalendarPlus className="h-5 w-5" />}
            title="Aucune course à venir"
            description="Le calendrier est libre. Ouvrez des créneaux pour recevoir des réservations."
            action={<ButtonLink href="/admin/calendrier" size="sm">Ouvrir le calendrier</ButtonLink>}
            className="py-8"
          />
        </Card>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Card>
          <Stat label="Aujourd'hui" value={String(kpis.coursesDuJour)} hint="courses au planning" tone={kpis.coursesDuJour > 0 ? "accent" : "default"} />
        </Card>
        <Card>
          <Stat label="À confirmer" value={String(kpis.enAttente)} hint="demandes en attente" tone={kpis.enAttente > 0 ? "warn" : "default"} />
        </Card>
        <Card>
          <Stat label="Encaissé ce mois" value={formatEuros(kpis.encaisseMois)} hint="acomptes payés" tone="success" />
        </Card>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Pipeline du mois", value: formatEuros(kpis.pipelineMois), hint: `${formatEuros(kpis.aEncaisser)} encore dus` },
          { label: "7 prochains jours", value: String(kpis.aVenir7j), hint: `${kpis.occupation} % des créneaux pris` },
          { label: "Clients", value: String(kpis.clientsCount), hint: `${kpis.annulationsMois} annulation(s) ce mois` },
          { label: "Créneaux ouverts", value: String(kpis.creneauxOuverts), hint: `${kpis.creneauxOccupes} occupés` },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-line bg-surface px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] muted">{item.label}</p>
            <p className="mt-1 font-display text-2xl font-semibold tracking-[-0.04em] tabular-nums">{item.value}</p>
            <p className="mt-0.5 text-[11px] muted">{item.hint}</p>
          </div>
        ))}
      </div>

      {data.paiementsEchoues.length > 0 ? (
        <Card className="mt-4 border-danger/30">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-danger">
            <AlertTriangle className="h-4 w-4" /> Paiements échoués
          </p>
          <ul className="mt-3 divide-y divide-line">
            {data.paiementsEchoues.map((course) => (
              <li key={course.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span>
                  {formatDateCourte(course.dateHeure)} · {course.depart} → {course.arrivee}
                </span>
                <span className="text-danger">{formatEuros(course.montantEstime ?? 0)}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <CourseList title="Planning du jour" empty="Pas de course aujourd'hui." courses={data.coursesDuJour} />
        <CourseList title="À confirmer" empty="Rien en attente." courses={data.enAttente} alert />
      </div>

      <CourseList
        className="mt-6"
        title="7 prochains jours"
        empty="Pas d'autre course sur 7 jours."
        courses={data.aVenir}
      />

      <div className="mt-6 grid gap-3 lg:grid-cols-2">
        <Card>
          <p className="aura-eyebrow">Mix du mois</p>
          <ul className="mt-4 grid gap-4">
            {Object.entries(data.parType).map(([type, count]) => (
              <li key={type}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span>{typeCourseLabels[type] ?? type}</span>
                  <span className="tabular-nums muted">{count}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-high">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(count / maxType) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <p className="aura-eyebrow">Acomptes · 6 mois</p>
          <div className="mt-4 flex h-36 items-end gap-2">
            {data.caParMois.map((mois) => (
              <div key={mois.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="flex w-full flex-1 items-end gap-0.5">
                  <div
                    className="w-full rounded-t bg-accent/25"
                    style={{ height: `${(mois.estime / maxCa) * 100}%` }}
                    title={`Estimé ${formatEuros(mois.estime)}`}
                  />
                  <div
                    className="w-full rounded-t bg-accent"
                    style={{ height: `${(mois.encaisse / maxCa) * 100}%` }}
                    title={`Encaissé ${formatEuros(mois.encaisse)}`}
                  />
                </div>
                <span className="text-[10px] uppercase tracking-[0.12em] muted">{formatMoisCourt(mois.start)}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] muted">Barre claire : estimé · barre vive : encaissé</p>
        </Card>
      </div>
    </div>
  );
}

function CourseList({
  title,
  empty,
  courses,
  alert,
  className,
}: {
  title: string;
  empty: string;
  courses: Course[];
  alert?: boolean;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="flex items-end justify-between gap-3">
        <h2 className="display-sub">{title}</h2>
        <Link href="/admin/reservations" className="text-xs muted underline decoration-line-strong underline-offset-4 hover:text-paper">
          Tout voir
        </Link>
      </div>
      {courses.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-line bg-surface p-4 text-sm muted">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[22px] border border-line bg-surface">
          {courses.map((course) => (
            <li key={course.id} className="grid gap-2 p-4 sm:grid-cols-[4.5rem_1fr_auto] sm:items-center">
              <div>
                <p className="font-display text-xl font-semibold tabular-nums leading-none">{formatHeure(course.dateHeure)}</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.12em] muted">{formatJourMoisCourt(course.dateHeure)}</p>
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {course.depart} → {course.arrivee}
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs muted">
                  <span>{clientLabel(course)}</span>
                  <span>· {course.nombrePassagers} pax</span>
                  {course.numeroVol ? (
                    <span className="inline-flex items-center gap-1">
                      · <Plane className="h-3 w-3" /> {course.numeroVol}
                    </span>
                  ) : null}
                </p>
              </div>
              <div className="text-xs sm:text-right">
                <p className={alert ? "text-warn" : "text-paper"}>{paiementLabel(course)}</p>
                <p className="mt-1 muted">{formatEuros(course.montantEstime ?? 0)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function clientLabel(course: Course) {
  if (course.pourAutrui && course.passagerNom) return course.passagerNom;
  return course.user.name ?? course.user.email;
}

function telephoneDe(course: Course) {
  if (course.pourAutrui && course.passagerTelephone) return course.passagerTelephone;
  return course.user.telephone;
}

function paiementLabel(course: Course) {
  const paye = montantPaye(course.paiements);
  if (paye > 0) return `${formatEuros(paye)} · ${statutPaiementLabels.PAYE}`;
  const dernier = course.paiements[0];
  if (dernier) return `${formatEuros(dernier.montant)} · ${statutPaiementLabels[dernier.statut]}`;
  return "—";
}
