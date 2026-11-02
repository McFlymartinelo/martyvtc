"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { fr } from "date-fns/locale";
import { CalendarX2, ChevronLeft, ChevronRight, Plus, Power, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button, EmptyState, IconButton, Select, Skeleton } from "@/src/aura/react";
import { cn } from "@/lib/utils";

type Creneau = {
  id: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  estDisponible: boolean;
  occupe: boolean;
};

const HEURES = ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"];
const DEFAULT_SLOTS = [
  ["08:00", "10:00"],
  ["10:00", "12:00"],
  ["14:00", "16:00"],
  ["16:00", "18:00"],
  ["18:00", "20:00"],
] as const;

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export function AvailabilityManager() {
  const [cursor, setCursor] = useState(startOfMonth(new Date()));
  const [creneaux, setCreneaux] = useState<Creneau[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(format(new Date(), "yyyy-MM-dd"));
  const [heureDebut, setHeureDebut] = useState("08:00");
  const [heureFin, setHeureFin] = useState("10:00");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    fetch(`/api/disponibilites?annee=${cursor.getFullYear()}&mois=${cursor.getMonth() + 1}`, { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json()) as { creneaux?: Creneau[]; error?: string; offline?: boolean };
        if (data.offline) throw new Error("Base de données indisponible.");
        if (!response.ok) throw new Error(data.error ?? "Calendrier indisponible.");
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
  }, [cursor, reloadKey]);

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

  const duJour = (byDay.get(selectedDay) ?? []).sort((a, b) => a.heureDebut.localeCompare(b.heureDebut));
  const ouvertsMois = creneaux.filter((creneau) => creneau.estDisponible).length;

  const refresh = () => setReloadKey((key) => key + 1);

  const post = async (body: unknown) => {
    setPending(true);
    setError(undefined);
    try {
      const response = await fetch("/api/disponibilites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "Impossible de modifier le calendrier.");
        return false;
      }
      refresh();
      return true;
    } catch {
      setError("Connexion impossible. Réessayez.");
      return false;
    } finally {
      setPending(false);
    }
  };

  const toggleDay = (ouvert: boolean) =>
    post({
      date: selectedDay,
      ouvert,
      creneaux: DEFAULT_SLOTS.map(([heureDebut, heureFin]) => ({ heureDebut, heureFin })),
    });

  const addSlot = () => {
    if (heureFin <= heureDebut) {
      setError("L'heure de fin doit être après l'heure de début.");
      return;
    }
    void post({ date: selectedDay, heureDebut, heureFin, estDisponible: true });
  };

  const toggleSlot = (creneau: Creneau) =>
    post({
      date: creneau.date,
      heureDebut: creneau.heureDebut,
      heureFin: creneau.heureFin,
      estDisponible: !creneau.estDisponible,
    });

  const removeSlot = async (id: string) => {
    setPending(true);
    setError(undefined);
    try {
      const response = await fetch(`/api/disponibilites?id=${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Suppression impossible.");
        return;
      }
      refresh();
    } catch {
      setError("Connexion impossible. Réessayez.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="rounded-[22px] border border-line bg-surface p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <IconButton
            label="Mois précédent"
            onClick={() => {
              const next = addMonths(cursor, -1);
              setCursor(next);
              setSelectedDay(format(startOfMonth(next), "yyyy-MM-dd"));
            }}
          >
            <ChevronLeft className="h-4 w-4" />
          </IconButton>
          <div className="text-center">
            <p className="font-display text-xl font-semibold first-letter:uppercase tracking-[-0.03em]">
              {format(cursor, "MMMM yyyy", { locale: fr })}
            </p>
            <p className="text-[11px] muted">{ouvertsMois} créneaux ouverts</p>
          </div>
          <IconButton
            label="Mois suivant"
            onClick={() => {
              const next = addMonths(cursor, 1);
              setCursor(next);
              setSelectedDay(format(startOfMonth(next), "yyyy-MM-dd"));
            }}
          >
            <ChevronRight className="h-4 w-4" />
          </IconButton>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.12em] muted">
          {WEEKDAYS.map((day) => (
            <div key={day}>{day}</div>
          ))}
        </div>

        {loading ? (
          <div className="mt-2 grid grid-cols-7 gap-1.5">
            {Array.from({ length: 35 }).map((_, index) => (
              <Skeleton key={index} className="aspect-square rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="mt-2 grid grid-cols-7 gap-1.5">
            {days.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const slots = byDay.get(key) ?? [];
              const open = slots.filter((slot) => slot.estDisponible).length;
              const occupied = slots.filter((slot) => slot.occupe).length;
              const inMonth = isSameMonth(day, cursor);
              const selected = key === selectedDay;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDay(key)}
                  aria-pressed={selected}
                  className={cn(
                    "relative flex aspect-square flex-col items-center justify-center rounded-xl border text-sm transition-colors",
                    !inMonth && "invisible",
                    inMonth && "border-line bg-surface hover:border-line-strong",
                    open > 0 && !selected && "border-accent/30",
                    selected && "border-accent bg-accent text-accent-fg",
                  )}
                >
                  <span className="font-semibold">{format(day, "d")}</span>
                  {open > 0 ? (
                    <span className={cn("mt-0.5 text-[9px] font-semibold", selected ? "text-accent-fg/70" : "text-accent-strong")}>
                      {occupied > 0 ? `${occupied} résa` : `${open} libre${open > 1 ? "s" : ""}`}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-[22px] border border-line bg-surface p-4 sm:p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] muted">Journée sélectionnée</p>
        <p className="mt-1 font-display text-xl font-semibold first-letter:uppercase tracking-[-0.03em]">
          {format(parseISO(selectedDay), "EEEE d MMMM", { locale: fr })}
        </p>

        <div className="mt-3 grid gap-2">
          <Button size="sm" variant="outline" loading={pending} onClick={() => void toggleDay(true)} icon={<Power className="h-4 w-4" />}>
            Ouvrir la journée
          </Button>
          <Button size="sm" variant="ghost" loading={pending} onClick={() => void toggleDay(false)} icon={<Power className="h-4 w-4" />}>
            Fermer la journée
          </Button>
        </div>

        <div className="mt-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] muted">Créneaux du jour</p>
          {duJour.length === 0 ? (
            <p className="mt-2 text-sm muted">Aucun créneau. Ouvrez la journée ou ajoutez une plage.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {duJour.map((creneau) => (
                <li key={creneau.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <div>
                    <p className="font-semibold tabular-nums">
                      {creneau.heureDebut}–{creneau.heureFin}
                    </p>
                    <p className="text-[11px] muted">
                      {creneau.occupe ? "Réservé" : creneau.estDisponible ? "Ouvert" : "Fermé"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void toggleSlot(creneau)}
                      disabled={pending || creneau.occupe}
                      className="rounded-lg px-2 py-1 text-[11px] font-semibold text-muted hover:bg-surface-raised hover:text-paper disabled:opacity-40"
                    >
                      {creneau.estDisponible ? "Fermer" : "Ouvrir"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeSlot(creneau.id)}
                      disabled={pending || creneau.occupe}
                      className="rounded-lg p-1.5 text-muted hover:bg-danger/10 hover:text-danger disabled:opacity-40"
                      aria-label={`Supprimer le créneau ${creneau.heureDebut}–${creneau.heureFin}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-4 border-t border-line pt-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] muted">Ajouter une plage</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Select label="Début" value={heureDebut} onChange={(event) => setHeureDebut(event.target.value)}>
              {HEURES.map((heure) => (
                <option key={heure} value={heure}>
                  {heure}
                </option>
              ))}
            </Select>
            <Select label="Fin" value={heureFin} onChange={(event) => setHeureFin(event.target.value)}>
              {HEURES.map((heure) => (
                <option key={heure} value={heure}>
                  {heure}
                </option>
              ))}
            </Select>
          </div>
          <Button size="sm" variant="soft" block className="mt-2" loading={pending} onClick={addSlot} icon={<Plus className="h-4 w-4" />}>
            Ajouter le créneau
          </Button>
        </div>

        {error ? <Alert tone="danger" className="mt-3">{error}</Alert> : null}

        {!loading && creneaux.length === 0 ? (
          <EmptyState
            icon={<CalendarX2 className="h-5 w-5" />}
            title="Mois vide"
            description="Ouvrez une journée pour créer les créneaux par défaut."
            className="py-4"
          />
        ) : null}
      </div>
    </div>
  );
}
