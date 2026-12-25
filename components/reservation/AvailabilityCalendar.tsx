"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isBefore,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { fr } from "date-fns/locale";
import { CalendarX2, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { EmptyState, IconButton, Skeleton } from "@/src/aura/react";
import { cn } from "@/lib/utils";

export type Creneau = {
  id: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  estDisponible: boolean;
  occupe: boolean;
};

type Props = {
  /** Trajet demandé : sa durée décide des créneaux possibles. */
  trajet: { typeCourse: string; zoneDepart: string; zoneArrivee: string; heuresDisposition: number };
  value?: string;
  onSelect: (iso: string) => void;
};

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export function AvailabilityCalendar({ trajet, value, onSelect }: Props) {
  const selectedDayKey = value ? value.slice(0, 10) : null;
  const [cursor, setCursor] = useState(() => (selectedDayKey ? startOfMonth(parseISO(selectedDayKey)) : startOfMonth(new Date())));
  const [dayKey, setDayKey] = useState<string | null>(selectedDayKey);
  const [creneaux, setCreneaux] = useState<Creneau[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (selectedDayKey) {
      setDayKey(selectedDayKey);
      setCursor(startOfMonth(parseISO(selectedDayKey)));
    }
  }, [selectedDayKey]);

  const { typeCourse, zoneDepart, zoneArrivee, heuresDisposition } = trajet;
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    const annee = cursor.getFullYear();
    const mois = cursor.getMonth() + 1;

    const requete = new URLSearchParams({ annee: String(annee), mois: String(mois), typeCourse, zoneDepart, zoneArrivee, heuresDisposition: String(heuresDisposition) });
    fetch(`/api/disponibilites?${requete}`, { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json()) as { creneaux?: Creneau[]; error?: string; offline?: boolean };
        if (data.offline || !response.ok) {
          throw new Error(data.error ?? "Calendrier momentanément indisponible.");
        }
        return data.creneaux ?? [];
      })
      .then((data) => {
        if (!cancelled) setCreneaux(data);
      })
      .catch((fetchError: unknown) => {
        if (!cancelled) {
          setCreneaux([]);
          setError(fetchError instanceof Error ? fetchError.message : "Calendrier indisponible.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cursor, reloadKey, typeCourse, zoneDepart, zoneArrivee, heuresDisposition]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const byDay = useMemo(() => {
    const map = new Map<string, Creneau[]>();
    for (const creneau of creneaux) {
      const list = map.get(creneau.date) ?? [];
      list.push(creneau);
      map.set(creneau.date, list);
    }
    return map;
  }, [creneaux]);

  const today = startOfDay(new Date());
  const slots = dayKey ? (byDay.get(dayKey) ?? []).filter((slot) => slot.estDisponible) : [];
  const hasAvailability = creneaux.some((creneau) => creneau.estDisponible);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <IconButton
          label="Mois précédent"
          onClick={() => {
            setDayKey(null);
            setCursor((current) => addMonths(current, -1));
          }}
        >
          <ChevronLeft className="h-4 w-4" />
        </IconButton>
        <p className="font-display text-xl font-semibold first-letter:uppercase tracking-[-0.03em]">
          {format(cursor, "MMMM yyyy", { locale: fr })}
        </p>
        <IconButton
          label="Mois suivant"
          onClick={() => {
            setDayKey(null);
            setCursor((current) => addMonths(current, 1));
          }}
        >
          <ChevronRight className="h-4 w-4" />
        </IconButton>
      </div>

      <div className="mt-5 grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.12em] muted">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      {loading ? (
        <div className="mt-2 grid grid-cols-7 gap-1.5" aria-busy="true" aria-label="Chargement du calendrier">
          {Array.from({ length: 35 }).map((_, index) => (
            <Skeleton key={index} className="aspect-square rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-7 gap-1.5">
          {days.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const daySlots = byDay.get(key) ?? [];
            const available = daySlots.some((slot) => slot.estDisponible);
            const inMonth = isSameMonth(day, cursor);
            const past = isBefore(endOfDaySafe(day), today);
            const isSelected = dayKey === key;
            const isToday = isSameDay(day, today);

            return (
              <button
                key={key}
                type="button"
                disabled={!inMonth || past || !available}
                onClick={() => setDayKey(key)}
                aria-label={`${format(day, "d MMMM yyyy", { locale: fr })}${available ? ", créneaux disponibles" : ", complet"}`}
                aria-pressed={isSelected}
                className={cn(
                  "relative grid aspect-square place-items-center rounded-xl border text-sm font-medium transition-colors",
                  !inMonth && "invisible",
                  inMonth && !available && "border-transparent text-[color:var(--aura-ink-3)]/50",
                  inMonth && available && "border-line bg-surface text-paper hover:border-line-strong",
                  isToday && !isSelected && "border-accent/40",
                  isSelected && "border-accent bg-accent text-accent-fg",
                  past && "cursor-not-allowed",
                )}
              >
                {format(day, "d")}
                {available && !isSelected ? (
                  <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-accent" aria-hidden />
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      {error ? (
        <div className="mt-4 rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger">
          <p>{error}</p>
          <button type="button" className="mt-2 underline underline-offset-4" onClick={() => setReloadKey((key) => key + 1)}>
            Réessayer
          </button>
        </div>
      ) : null}

      {!loading && !hasAvailability && !error ? (
        <div className="mt-4">
          <EmptyState
            icon={<CalendarX2 className="h-5 w-5" />}
            title="Aucun créneau ce mois-ci"
            description="Essayez le mois suivant ou contactez-moi directement pour une demande urgente."
            className="py-8"
          />
        </div>
      ) : null}

      {dayKey && !error ? (
        <div className="mt-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">
              {format(parseISO(dayKey), "EEEE d MMMM", { locale: fr })}
            </p>
            {loading ? <Loader2 className="h-4 w-4 animate-spin text-accent" aria-label="Chargement" /> : null}
          </div>

          {loading ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-10 w-20 rounded-full" />
              ))}
            </div>
          ) : slots.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {slots.map((slot) => {
                const iso = `${slot.date}T${slot.heureDebut}:00`;
                const active = value === iso;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => onSelect(iso)}
                    aria-pressed={active}
                    className={cn(
                      "min-h-10 rounded-full border px-4 text-sm font-semibold tabular-nums transition-colors",
                      active
                        ? "border-accent bg-accent text-accent-fg"
                        : "border-line bg-surface text-paper hover:border-line-strong",
                    )}
                  >
                    {slot.heureDebut}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="mt-2 text-sm muted">Cette journée est complète. Choisissez une autre date.</p>
          )}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-4 text-xs muted">
        <span className="inline-flex items-center gap-2">
          <i className="h-2 w-2 rounded-full bg-accent" aria-hidden /> Disponible
        </span>
        <span className="inline-flex items-center gap-2">
          <i className="h-2 w-2 rounded-full bg-line-strong" aria-hidden /> Complet
        </span>
      </div>
    </div>
  );
}

function endOfDaySafe(day: Date) {
  const copy = new Date(day);
  copy.setHours(23, 59, 59, 999);
  return copy;
}
