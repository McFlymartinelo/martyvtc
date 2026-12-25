"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { brand } from "@/config/brand";
import type { AeroportId, ZoneId } from "@/config/tarifs";
import { useTarifs } from "@/components/providers/TarifsProvider";
import { estimerDevis, type TypeCourse } from "@/lib/quote";

const AEROPORTS: { id: AeroportId; label: string }[] = [
  { id: "cdg", label: "Roissy-CDG" },
  { id: "orly", label: "Orly" },
  { id: "beauvais", label: "Beauvais" },
];
const VILLES: { id: "paris" | "banlieue"; label: string }[] = [
  { id: "paris", label: "Paris" },
  { id: "banlieue", label: "Petite couronne" },
];
const ZONES: { id: ZoneId; label: string }[] = [...VILLES, ...AEROPORTS];
const TYPES: { id: TypeCourse; label: string }[] = [
  { id: "ville", label: "En ville" },
  { id: "aeroport", label: "Aéroport" },
  { id: "disposition", label: "À la journée" },
];

const euros = (c: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);

/** Le « bon de course » de l'accueil : un vrai calcul, avec les tarifs réglés dans l'admin. */
export function BonDeCourse() {
  const t = useTarifs();
  const id = useId();
  const [type, setType] = useState<TypeCourse>("aeroport");
  const [direction, setDirection] = useState<"vers" | "depuis">("vers");
  const [aeroport, setAeroport] = useState<AeroportId>("cdg");
  const [ville, setVille] = useState<"paris" | "banlieue">("paris");
  const [depart, setDepart] = useState<ZoneId>("paris");
  const [arrivee, setArrivee] = useState<ZoneId>("paris");
  const [heures, setHeures] = useState(Math.max(3, t.dispositionMinimumHeures));

  const [za, zb]: [ZoneId, ZoneId] =
    type === "aeroport" ? (direction === "vers" ? [ville, aeroport] : [aeroport, ville]) : [depart, type === "disposition" ? depart : arrivee];
  const devis = useMemo(
    () => estimerDevis({ typeCourse: type, zoneDepart: za, zoneArrivee: zb, dateHeure: null, heuresDisposition: heures, siegeEnfant: false }, t),
    [type, za, zb, heures, t],
  );

  const href = useMemo(() => {
    const p = new URLSearchParams({ type });
    if (type === "aeroport") {
      p.set("air", aeroport);
      p.set("dir", direction);
      p.set("ville", ville);
    } else {
      p.set("from", depart);
      p.set("to", type === "disposition" ? depart : arrivee);
      if (type === "disposition") p.set("h", String(heures));
    }
    return `/reservation?${p}`;
  }, [type, aeroport, direction, ville, depart, arrivee, heures]);

  const heuresMin = Math.max(3, t.dispositionMinimumHeures);

  return (
    <form className="bon" aria-labelledby={`${id}-titre`} onSubmit={(e) => e.preventDefault()}>
      <div className="bon-head">
        <h2 id={`${id}-titre`}>Bon de course</h2>
        <span>prix immédiat</span>
      </div>

      <fieldset className="choices">
        <legend className="sr-only">Type de trajet</legend>
        {TYPES.map((x) => (
          <label key={x.id} className={type === x.id ? "on" : ""}>
            <input type="radio" name={`${id}-type`} value={x.id} checked={type === x.id} onChange={() => setType(x.id)} />
            {x.label}
          </label>
        ))}
      </fieldset>

      {type === "aeroport" ? (
        <>
          <div className="ligne">
            <label htmlFor={`${id}-sens`}>Sens</label>
            <select id={`${id}-sens`} value={direction} onChange={(e) => setDirection(e.target.value as "vers" | "depuis")}>
              <option value="vers">Je pars à l’aéroport</option>
              <option value="depuis">Je reviens de l’aéroport</option>
            </select>
          </div>
          <div className="ligne">
            <label htmlFor={`${id}-air`}>Aéroport</label>
            <select id={`${id}-air`} value={aeroport} onChange={(e) => setAeroport(e.target.value as AeroportId)}>
              {AEROPORTS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
          <div className="ligne">
            <label htmlFor={`${id}-ville`}>{direction === "vers" ? "Départ" : "Arrivée"}</label>
            <select id={`${id}-ville`} value={ville} onChange={(e) => setVille(e.target.value as "paris" | "banlieue")}>
              {VILLES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </>
      ) : (
        <>
          <div className="ligne">
            <label htmlFor={`${id}-dep`}>{type === "disposition" ? "Prise en charge" : "Départ"}</label>
            <select id={`${id}-dep`} value={depart} onChange={(e) => setDepart(e.target.value as ZoneId)}>
              {(type === "disposition" ? VILLES : ZONES).map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label}
                </option>
              ))}
            </select>
          </div>
          {type === "ville" ? (
            <div className="ligne">
              <label htmlFor={`${id}-arr`}>Arrivée</label>
              <select id={`${id}-arr`} value={arrivee} onChange={(e) => setArrivee(e.target.value as ZoneId)}>
                {ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="ligne">
              <label htmlFor={`${id}-h`}>Durée</label>
              <select id={`${id}-h`} value={heures} onChange={(e) => setHeures(Number(e.target.value))}>
                {Array.from({ length: 12 - heuresMin + 1 }, (_, i) => heuresMin + i).map((h) => (
                  <option key={h} value={h}>
                    {h} heures
                  </option>
                ))}
              </select>
            </div>
          )}
        </>
      )}

      <div className="total">
        <div className="p" aria-live="polite">
          {euros(devis.totalCents)}
        </div>
        <div className="stamp" aria-hidden>
          <span>
            PRIX<b>FIXE</b>sans compteur
          </span>
        </div>
        <small>
          {brand.paiementAvantCourse ? (
            <>
              dont acompte <span className="lin">{euros(devis.aReglerCents)}</span>
              <br />
              le reste à bord
            </>
          ) : (
            "réglé à bord"
          )}
        </small>
      </div>
      <Link className="btn" href={href}>
        Retenir ce trajet
      </Link>
      <p className="fine">
        Hors supplément de nuit ({t.nuitDebutHeure} h – {t.nuitFinHeure} h). Annulation gratuite jusqu’à quatre heures avant.
      </p>
    </form>
  );
}
