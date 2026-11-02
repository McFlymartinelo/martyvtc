"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarX2,
  Check,
  CircleCheck,
  MessageCircle,
  Phone,
  Plane,
  Search,
  UserRound,
  Wallet,
} from "lucide-react";
import { Badge, Button, EmptyState, Input, Sheet } from "@/src/aura/react";
import { Alert } from "@/components/ui/Alert";
import { PaymentStatus, ReservationStatus } from "@/components/ui/StatusBadge";
import { formatDateLongue, formatHeure, formatJourNum, formatMoisCourt } from "@/lib/dates";
import { statutPaiementLabels, typeCourseLabels } from "@/lib/labels";
import { formatEuros } from "@/lib/utils";
import { whatsappDigits } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

type StatutReservation = "EN_ATTENTE" | "CONFIRMEE" | "TERMINEE" | "ANNULEE";
type StatutPaiement = "EN_ATTENTE" | "PAYE" | "ECHOUE" | "REMBOURSE";

export type ReservationRow = {
  id: string;
  depart: string;
  arrivee: string;
  dateHeure: string;
  nombrePassagers: number;
  statut: StatutReservation;
  typeCourse: string;
  numeroVol?: string | null;
  terminal?: string | null;
  heureAtterrissage?: string | null;
  attenteApresVol?: boolean;
  siegeEnfant?: boolean;
  heuresDisposition?: number | null;
  pourAutrui?: boolean;
  passagerNom?: string | null;
  passagerTelephone?: string | null;
  commentaire?: string | null;
  montantEstime?: number | null;
  createdAt?: string;
  user: { name: string | null; email: string; telephone: string | null };
  paiements: { montant: number; statut: StatutPaiement }[];
};

const FILTERS = [
  { id: "upcoming", label: "À venir" },
  { id: "pending", label: "En attente" },
  { id: "all", label: "Toutes" },
  { id: "cancelled", label: "Annulées" },
] as const;

type Filter = (typeof FILTERS)[number]["id"];

export function ReservationTable({ reservations }: { reservations: ReservationRow[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("upcoming");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState<string>();

  const selected = reservations.find((reservation) => reservation.id === selectedId) ?? null;
  const now = Date.now();

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return reservations.filter((reservation) => {
      const future = new Date(reservation.dateHeure).getTime() >= now;
      const matchFilter =
        filter === "all"
          ? true
          : filter === "pending"
            ? reservation.statut === "EN_ATTENTE"
            : filter === "cancelled"
              ? reservation.statut === "ANNULEE"
              : future && reservation.statut !== "ANNULEE" && reservation.statut !== "TERMINEE";

      if (!matchFilter) return false;
      if (!search) return true;

      return [
        reservation.depart,
        reservation.arrivee,
        reservation.user.name,
        reservation.user.email,
        reservation.user.telephone,
        reservation.numeroVol,
        reservation.passagerNom,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(search));
    });
  }, [filter, now, query, reservations]);

  const update = async (id: string, statut: StatutReservation) => {
    setPending(true);
    setError(undefined);
    try {
      const response = await fetch(`/api/reservations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "Mise à jour impossible.");
        return;
      }
      setConfirmCancel(false);
      router.refresh();
    } catch {
      setError("Mise à jour impossible. Vérifiez votre réseau.");
    } finally {
      setPending(false);
    }
  };

  const close = () => {
    setSelectedId(null);
    setError(undefined);
    setConfirmCancel(false);
  };

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                "min-h-9 rounded-full border px-3.5 text-xs font-semibold transition-colors",
                filter === item.id
                  ? "border-accent bg-accent text-accent-fg"
                  : "border-line bg-surface text-muted hover:border-line-strong hover:text-paper",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input
            aria-label="Rechercher une réservation"
            placeholder="Client, trajet, vol…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="mt-4">
        {filtered.length === 0 ? (
          <div className="rounded-[22px] border border-line bg-surface">
            <EmptyState
              icon={<CalendarX2 className="h-5 w-5" />}
              title="Aucune réservation"
              description={query ? "Aucun résultat pour cette recherche." : "Rien dans cette catégorie pour le moment."}
            />
          </div>
        ) : (
          <ul className="grid gap-2">
            {filtered.map((reservation) => {
              const paye = reservation.paiements
                .filter((paiement) => paiement.statut === "PAYE")
                .reduce((sum, paiement) => sum + paiement.montant, 0);
              const date = new Date(reservation.dateHeure);

              return (
                <li key={reservation.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(reservation.id);
                      setConfirmCancel(false);
                      setError(undefined);
                    }}
                    className="w-full rounded-[22px] border border-line bg-surface p-4 text-left transition-colors hover:border-line-strong sm:p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex gap-4">
                        <div className="grid w-14 shrink-0 place-items-center rounded-xl bg-accent-soft py-2 text-center text-accent-strong">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.12em]">{formatMoisCourt(date)}</span>
                          <span className="font-display text-xl font-semibold leading-none">{formatJourNum(date)}</span>
                          <span className="mt-1 text-[10px] tabular-nums">{formatHeure(date)}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-paper">
                            {reservation.depart} → {reservation.arrivee}
                          </p>
                          <p className="mt-1 text-xs muted">
                            {reservation.user.name ?? reservation.user.email} · {reservation.nombrePassagers} pax
                            {reservation.numeroVol ? ` · vol ${reservation.numeroVol}` : ""}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <ReservationStatus statut={reservation.statut} />
                            {reservation.paiements[0] ? <PaymentStatus statut={reservation.paiements[0].statut} /> : null}
                            <Badge tone="neutral">{typeCourseLabels[reservation.typeCourse] ?? reservation.typeCourse}</Badge>
                          </div>
                        </div>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-sm font-semibold tabular-nums">
                          {reservation.montantEstime ? formatEuros(reservation.montantEstime) : "—"}
                        </p>
                        <p className="mt-1 text-[11px] muted">
                          {paye > 0 ? `${formatEuros(paye)} encaissé` : "Aucun paiement"}
                        </p>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Sheet open={selected != null} onClose={close} title="Réservation" description={selected ? `${selected.depart} → ${selected.arrivee}` : undefined}>
        {selected ? (
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <ReservationStatus statut={selected.statut} />
              {selected.paiements[0] ? <PaymentStatus statut={selected.paiements[0].statut} /> : null}
              <Badge tone="neutral">{typeCourseLabels[selected.typeCourse] ?? selected.typeCourse}</Badge>
            </div>

            <dl className="grid gap-3 text-sm">
              <Detail icon={<CalendarX2 className="h-4 w-4" />} label="Quand">
                <span className="inline-block first-letter:uppercase">{formatDateLongue(new Date(selected.dateHeure))}</span>
              </Detail>
              <Detail icon={<UserRound className="h-4 w-4" />} label="Client">
                {selected.user.name ?? selected.user.email}
                <br />
                <span className="muted">{selected.user.email}</span>
                {selected.user.telephone ? (
                  <>
                    <br />
                    <span className="muted">{selected.user.telephone}</span>
                  </>
                ) : null}
              </Detail>
              {selected.pourAutrui ? (
                <Detail icon={<UserRound className="h-4 w-4" />} label="Passager">
                  {selected.passagerNom}
                  {selected.passagerTelephone ? ` · ${selected.passagerTelephone}` : ""}
                </Detail>
              ) : null}
              {selected.numeroVol ? (
                <Detail icon={<Plane className="h-4 w-4" />} label="Vol">
                  {selected.numeroVol}
                  {selected.terminal ? ` · Terminal ${selected.terminal}` : ""}
                  {selected.heureAtterrissage ? ` · atterrissage ${selected.heureAtterrissage}` : ""}
                  {selected.attenteApresVol ? " · +45 min" : ""}
                </Detail>
              ) : null}
              {selected.heuresDisposition ? (
                <Detail icon={<CalendarX2 className="h-4 w-4" />} label="Durée">
                  {selected.heuresDisposition} heures
                </Detail>
              ) : null}
              <Detail icon={<Wallet className="h-4 w-4" />} label="Montant">
                <span className="font-display text-xl font-semibold tabular-nums">
                  {selected.montantEstime ? formatEuros(selected.montantEstime) : "—"}
                </span>
                <span className="ml-2 text-xs muted">au total</span>
                <div className="mt-1 text-xs muted">
                  {selected.paiements.length === 0
                    ? "Aucun paiement enregistré"
                    : selected.paiements
                        .map((paiement) => `${formatEuros(paiement.montant)} · ${statutPaiementLabels[paiement.statut]}`)
                        .join(" · ")}
                </div>
              </Detail>
              {selected.commentaire ? (
                <Detail icon={<MessageCircle className="h-4 w-4" />} label="Commentaire">
                  {selected.commentaire}
                </Detail>
              ) : null}
            </dl>

            <div className="flex flex-wrap gap-2">
              {telephone(selected) ? (
                <>
                  <a href={`tel:${telephone(selected)}`} className="aura-btn aura-btn--outline aura-btn--sm">
                    <Phone className="h-4 w-4" /> Appeler
                  </a>
                  <a
                    href={`https://wa.me/${whatsappDigits(telephone(selected) ?? "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="aura-btn aura-btn--outline aura-btn--sm"
                  >
                    WhatsApp
                  </a>
                </>
              ) : null}
              {selected.statut === "EN_ATTENTE" ? (
                <Button size="sm" loading={pending} onClick={() => void update(selected.id, "CONFIRMEE")} icon={<Check className="h-4 w-4" />}>
                  Confirmer
                </Button>
              ) : null}
              {selected.statut === "CONFIRMEE" ? (
                <Button size="sm" loading={pending} onClick={() => void update(selected.id, "TERMINEE")} icon={<CircleCheck className="h-4 w-4" />}>
                  Terminer
                </Button>
              ) : null}
              {selected.statut !== "ANNULEE" && selected.statut !== "TERMINEE" ? (
                <Button
                  size="sm"
                  variant={confirmCancel ? "danger" : "ghost"}
                  loading={pending}
                  onClick={() => {
                    if (confirmCancel) void update(selected.id, "ANNULEE");
                    else setConfirmCancel(true);
                  }}
                  icon={<CalendarX2 className="h-4 w-4" />}
                >
                  {confirmCancel ? "Confirmer l'annulation" : "Annuler"}
                </Button>
              ) : null}
            </div>

            {error ? <Alert tone="danger">{error}</Alert> : null}
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}

function Detail({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 text-accent" aria-hidden>
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] muted">{label}</dt>
        <dd className="mt-0.5">{children}</dd>
      </div>
    </div>
  );
}

function telephone(reservation: ReservationRow) {
  if (reservation.pourAutrui && reservation.passagerTelephone) return reservation.passagerTelephone;
  return reservation.user.telephone;
}
