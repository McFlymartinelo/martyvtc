"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Clock, Plane, Sparkles } from "lucide-react";
import { Card, Chip, Select } from "@/src/aura/react";
import { aeroports, zones, type AeroportId, type ZoneId } from "@/config/tarifs";
import { estimerDevis, type TypeCourse } from "@/lib/quote";
import { useTarifs } from "@/components/providers/TarifsProvider";
import { formatEuros } from "@/lib/utils";

const TYPES: Array<{ id: TypeCourse; label: string }> = [
  { id: "ville", label: "Ville" },
  { id: "aeroport", label: "Aéroport" },
  { id: "disposition", label: "À disposition" },
];

const ZONE_LABELS: Record<string, string> = Object.fromEntries(zones.map((zone) => [zone.id, zone.label]));

export function QuickQuote() {
  const tarifs = useTarifs();
  const [typeCourse, setTypeCourse] = useState<TypeCourse>("aeroport");
  const [direction, setDirection] = useState<"depuis" | "vers">("depuis");
  const [aeroport, setAeroport] = useState<AeroportId>("cdg");
  const [zoneVille, setZoneVille] = useState<ZoneId>("paris");
  const [zoneDepart, setZoneDepart] = useState<ZoneId>("paris");
  const [zoneArrivee, setZoneArrivee] = useState<ZoneId>("paris");
  const [heures, setHeures] = useState(3);

  const zonesEffectives = useMemo(() => {
    if (typeCourse === "aeroport") {
      return direction === "vers"
        ? { zoneDepart: zoneVille, zoneArrivee: aeroport as ZoneId }
        : { zoneDepart: aeroport as ZoneId, zoneArrivee: zoneVille };
    }
    return { zoneDepart, zoneArrivee };
  }, [aeroport, direction, typeCourse, zoneArrivee, zoneDepart, zoneVille]);

  const quote = useMemo(
    () =>
      estimerDevis({
        typeCourse,
        zoneDepart: zonesEffectives.zoneDepart,
        zoneArrivee: zonesEffectives.zoneArrivee,
        // Estimation de base : le supplément nuit est ajouté une fois l'heure
        // de prise en charge choisie dans le parcours de réservation.
        dateHeure: null,
        heuresDisposition: heures,
        siegeEnfant: false,
      }, tarifs),
    [heures, tarifs, typeCourse, zonesEffectives],
  );

  const href = useMemo(() => {
    const params = new URLSearchParams({ type: typeCourse });
    if (typeCourse === "aeroport") {
      params.set("air", aeroport);
      params.set("dir", direction);
      params.set("ville", zoneVille);
    } else if (typeCourse === "disposition") {
      params.set("from", zoneDepart);
      params.set("to", zoneDepart);
      params.set("h", String(heures));
    } else {
      params.set("from", zoneDepart);
      params.set("to", zoneArrivee);
    }
    return `/reservation?${params.toString()}`;
  }, [aeroport, direction, heures, typeCourse, zoneArrivee, zoneDepart, zoneVille]);

  return (
    <Card className="border-line-strong bg-surface/95">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="aura-eyebrow">Devis express</p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-[-0.03em]">
            Un prix en 3 secondes.
          </h2>
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-accent-soft text-accent-strong">
          <Sparkles className="h-4 w-4" aria-hidden />
        </span>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {TYPES.map((type) => (
          <Chip key={type.id} active={typeCourse === type.id} onClick={() => setTypeCourse(type.id)}>
            {type.label}
          </Chip>
        ))}
      </div>

      <div className="mt-4 grid gap-3">
        {typeCourse === "aeroport" ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Chip active={direction === "depuis"} onClick={() => setDirection("depuis")}>
                Depuis l&apos;aéroport
              </Chip>
              <Chip active={direction === "vers"} onClick={() => setDirection("vers")}>
                Vers l&apos;aéroport
              </Chip>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Aéroport"
                value={aeroport}
                onChange={(event) => setAeroport(event.target.value as AeroportId)}
              >
                {aeroports.map((airport) => (
                  <option key={airport} value={airport}>
                    {ZONE_LABELS[airport]}
                  </option>
                ))}
              </Select>
              <Select
                label="Côté ville"
                value={zoneVille}
                onChange={(event) => setZoneVille(event.target.value as ZoneId)}
              >
                <option value="paris">Paris</option>
                <option value="banlieue">Banlieue</option>
              </Select>
            </div>
          </>
        ) : null}

        {typeCourse === "ville" ? (
          <div className="grid grid-cols-2 gap-3">
            <Select label="Départ" value={zoneDepart} onChange={(event) => setZoneDepart(event.target.value as ZoneId)}>
              {zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.label}
                </option>
              ))}
            </Select>
            <Select label="Arrivée" value={zoneArrivee} onChange={(event) => setZoneArrivee(event.target.value as ZoneId)}>
              {zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.label}
                </option>
              ))}
            </Select>
          </div>
        ) : null}

        {typeCourse === "disposition" ? (
          <div className="grid grid-cols-2 gap-3">
            <Select label="Zone" value={zoneDepart} onChange={(event) => setZoneDepart(event.target.value as ZoneId)}>
              <option value="paris">Paris</option>
              <option value="banlieue">Banlieue</option>
            </Select>
            <Select label="Durée" value={heures} onChange={(event) => setHeures(Number(event.target.value))}>
              {[3, 4, 5, 6, 8, 10, 12].map((value) => (
                <option key={value} value={value}>
                  {value} heures
                </option>
              ))}
            </Select>
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex items-end justify-between gap-4 border-t border-line pt-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] muted">Estimation</p>
          <p className="font-display text-4xl font-semibold tracking-[-0.04em] aura-num">
            {formatEuros(quote.totalCents)}
          </p>
          <p className="mt-1 text-xs muted">{quote.label}</p>
        </div>
        <a href={href} className="aura-btn aura-btn--primary">
          Continuer <ArrowRight className="h-4 w-4" />
        </a>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[11px] muted">
        {typeCourse === "aeroport" ? <Plane className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
        Prix indicatif · confirmé avant paiement. Annulation gratuite jusqu&apos;à 4 h avant.
      </p>
    </Card>
  );
}
