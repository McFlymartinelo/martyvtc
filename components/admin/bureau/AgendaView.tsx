"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { CourseDrawer } from "@/components/admin/bureau/CourseDrawer";
import { useDrawer } from "@/components/admin/bureau/CoursesView";
import { duree, eur, heure } from "@/components/admin/bureau/format";
import { planifier, type Etape } from "@/lib/vehicule-electrique";
import { useElectrique } from "@/components/providers/TarifsProvider";
import { dureeCourse, nomClient, type ClientMini, type CourseDTO } from "@/lib/admin-courses-shared";
import { JOURS_COURT, MOIS_COURT, MOIS_LONG, libelleJour } from "@/lib/admin-agenda";
import { heureMinuteParis, ymdInZone } from "@/lib/dates";

export type CreneauOuvert = { jour: string; debut: string; fin: string };

const H0 = 5;
const H1 = 24;
const PX = 46;

const minutesDe = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Répartit les courses qui se chevauchent sur plusieurs colonnes. */
function disposer(courses: CourseDTO[], plan: Map<string, Etape>) {
  const items = courses
    .map((c) => {
      const debut = minutesDe(heureMinuteParis(new Date(c.dateHeure)));
      return { c, debut, fin: debut + Math.max(30, dureeCourse(c) + (plan.get(c.id)?.enRouteMinutes ?? 0)), lane: 0, lanes: 1 };
    })
    .sort((a, b) => a.debut - b.debut);
  let groupe: typeof items = [];
  let finGroupe = -1;
  const fermer = () => {
    const n = Math.max(1, ...groupe.map((i) => i.lane + 1));
    groupe.forEach((i) => (i.lanes = n));
    groupe = [];
  };
  for (const it of items) {
    if (it.debut >= finGroupe) fermer();
    const occupees = new Set(groupe.filter((g) => g.fin > it.debut).map((g) => g.lane));
    let lane = 0;
    while (occupees.has(lane)) lane++;
    it.lane = lane;
    groupe.push(it);
    finGroupe = Math.max(finGroupe, it.fin);
  }
  fermer();
  return items;
}

export function AgendaView(props: {
  vue: "semaine" | "mois";
  reference: string;
  aujourdhui: string;
  jours: string[];
  courses: CourseDTO[];
  clients: ClientMini[];
  creneaux: CreneauOuvert[];
  precedent: string;
  suivant: string;
}) {
  const { vue, reference, aujourdhui, jours, courses, clients, creneaux } = props;
  const [drawer, setDrawer] = useDrawer(courses);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const electrique = useElectrique();
  const plan = new Map(planifier(courses.filter((c) => c.statut !== "ANNULEE"), electrique).map((e) => [e.id, e]));
  const parId = new Map(courses.map((c) => [c.id, c]));
  const enConflit = courses.filter((c) => plan.get(c.id)?.conflit && c.statut !== "TERMINEE" && new Date(c.dateHeure) > (now ?? new Date(0)));

  const parJour = new Map<string, CourseDTO[]>();
  for (const c of courses) {
    const j = ymdInZone(new Date(c.dateHeure));
    parJour.set(j, [...(parJour.get(j) ?? []), c]);
  }

  const visibles = vue === "mois" ? courses.filter((c) => ymdInZone(new Date(c.dateHeure)).slice(0, 7) === reference.slice(0, 7)) : courses;
  const actives = visibles.filter((c) => c.statut !== "ANNULEE");
  const [y, m] = reference.split("-").map(Number);
  const titre =
    vue === "semaine"
      ? `${libelleJour(jours[0])} – ${libelleJour(jours[6])} ${jours[6].slice(0, 4)}`
      : `${MOIS_LONG[m - 1]} ${y}`;

  const lien = (d: string, v = vue) => `/admin/agenda?d=${d}&vue=${v}`;

  return (
    <>
      <PageHead title={<>L’<i>agenda</i></>}>
        <Link className="b-btn line" href="/admin/calendrier">
          Gérer les créneaux ouverts
        </Link>
        <button type="button" className="b-btn" onClick={() => setDrawer({ mode: "creer" })}>
          + Nouvelle course
        </button>
      </PageHead>
      <div className="b-page">
        <div className="b-toolbar">
          <Link className="b-btn line sm" href={lien(props.precedent)} aria-label="Période précédente">
            ‹
          </Link>
          <Link className="b-btn line sm" href={lien(aujourdhui)}>
            Aujourd’hui
          </Link>
          <Link className="b-btn line sm" href={lien(props.suivant)} aria-label="Période suivante">
            ›
          </Link>
          <b style={{ fontSize: 19, fontWeight: 500, marginLeft: 6 }}>{titre}</b>
          <span className="num" style={{ color: "var(--b-ink-3)", fontSize: 14 }}>
            · {actives.length} course{actives.length > 1 ? "s" : ""} · {eur(actives.reduce((s, c) => s + (c.montant ?? 0), 0))}
            {actives.some((c) => c.kilometres) ? ` · ${actives.reduce((s, c) => s + (c.kilometres ?? 0), 0)} km` : ""}
          </span>
          <span className="spacer" />
          <div className="b-seg">
            <Link className={vue === "semaine" ? "on" : ""} href={lien(reference, "semaine")}>
              Semaine
            </Link>
            <Link className={vue === "mois" ? "on" : ""} href={lien(reference, "mois")}>
              Mois
            </Link>
          </div>
        </div>
        <div className="b-legend">
          <span className="b-chip CONFIRMEE">Confirmée</span>
          <span className="b-chip EN_ATTENTE">À confirmer</span>
          <span className="b-chip TERMINEE">Terminée</span>
          {vue === "semaine" ? (
            <>
              <span>
                <i className="open-sw" />
                ouvert à la réservation en ligne
              </span>
              <span>
                <i className="recharge-sw" />
                retour et recharge du van
              </span>
              <i style={{ color: "var(--b-ink-3)" }}>Cliquez sur un créneau vide pour créer une course.</i>
            </>
          ) : null}
        </div>

        {enConflit.length ? (
          <ul className="b-conflits" role="status">
            {enConflit.map((c) => {
              const conflit = plan.get(c.id)!.conflit!;
              const avant = parId.get(conflit.avec);
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => setDrawer({ mode: "voir", course: c })}>
                    {libelleJour(ymdInZone(new Date(c.dateHeure)))}, {heure(c.dateHeure)} · {nomClient(c.client)}
                  </button>{" "}
                  : il manque {duree(conflit.minutes)} après {avant ? `la course de ${heure(avant.dateHeure)}` : "la course précédente"} (trajet, retour et recharge).
                </li>
              );
            })}
          </ul>
        ) : null}

        {vue === "semaine" ? (
          <Semaine
            plan={plan}
            jours={jours}
            aujourdhui={aujourdhui}
            parJour={parJour}
            creneaux={creneaux}
            now={now}
            onOpen={(c) => setDrawer({ mode: "voir", course: c })}
            onCreate={(dateHeure) => setDrawer({ mode: "creer", preset: { dateHeure } })}
          />
        ) : (
          <Mois jours={jours} reference={reference} aujourdhui={aujourdhui} parJour={parJour} lien={lien} />
        )}
      </div>
      <CourseDrawer state={drawer} clients={clients} onChange={setDrawer} />
    </>
  );
}

function Semaine({
  plan,
  jours,
  aujourdhui,
  parJour,
  creneaux,
  now,
  onOpen,
  onCreate,
}: {
  plan: Map<string, Etape>;
  jours: string[];
  aujourdhui: string;
  parJour: Map<string, CourseDTO[]>;
  creneaux: CreneauOuvert[];
  now: Date | null;
  onOpen: (c: CourseDTO) => void;
  onCreate: (dateHeure: string) => void;
}) {
  const hauteur = (H1 - H0) * PX;
  const top = (min: number) => Math.max(0, ((min - H0 * 60) / 60) * PX);
  const nowMin = now ? minutesDe(heureMinuteParis(now)) : null;

  return (
    <div className="b-cal-wrap">
      <div className="b-cal">
        <div className="dh" />
        {jours.map((j, i) => {
          const cs = (parJour.get(j) ?? []).filter((c) => c.statut !== "ANNULEE");
          return (
            <div key={j} className={`dh ${j === aujourdhui ? "today" : ""}`}>
              <small>{JOURS_COURT[i]}</small>
              <b>{Number(j.slice(8))}</b>
              <em className="num">{cs.length ? eur(cs.reduce((s, c) => s + (c.montant ?? 0), 0)) : " "}</em>
            </div>
          );
        })}
        <div>
          {Array.from({ length: H1 - H0 }, (_, i) => (
            <div key={i} className="hl" style={{ height: PX }}>
              {i ? `${H0 + i} h` : ""}
            </div>
          ))}
        </div>
        {jours.map((j) => (
          <div
            key={j}
            className={`day ${j === aujourdhui ? "today" : ""}`}
            style={{ height: hauteur }}
            onClick={(e) => {
              const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
              const demi = Math.floor((y / PX) * 2);
              const h = H0 + Math.floor(demi / 2);
              onCreate(`${j}T${String(Math.min(h, 23)).padStart(2, "0")}:${demi % 2 ? "30" : "00"}`);
            }}
          >
            {creneaux
              .filter((cr) => cr.jour === j)
              .map((cr) => (
                <div
                  key={cr.debut}
                  className="b-open"
                  style={{ top: top(minutesDe(cr.debut)), height: ((minutesDe(cr.fin) - minutesDe(cr.debut)) / 60) * PX }}
                  title={`Ouvert à la réservation ${cr.debut}–${cr.fin}`}
                />
              ))}
            {(parJour.get(j) ?? []).map((c) => {
              const e = plan.get(c.id);
              if (!e || e.finOccupation <= e.finCourse) return null;
              const debut = minutesDe(heureMinuteParis(new Date(c.dateHeure)));
              const de = debut + (e.finCourse - e.debut) / 60000;
              const a = Math.min(H1 * 60, debut + (e.finOccupation - e.debut) / 60000);
              if (a <= Math.max(de, H0 * 60)) return null;
              const texte = e.rechargeMinutes ? `Retour, puis recharge ${duree(e.rechargeMinutes)} · ${e.batterieApres} → ${e.batteriePrete} %` : `Retour · ${e.batterieApres} %`;
              return (
                <div key={`suite-${c.id}`} className={`b-suite ${e.rechargeMinutes ? "recharge" : ""}`} style={{ top: top(de), height: top(a) - top(de) }} title={texte}>
                  {texte}
                </div>
              );
            })}
            {disposer(parJour.get(j) ?? [], plan).map(({ c, debut, fin, lane, lanes }) => {
              const h = Math.max(34, Math.min(fin, H1 * 60) - Math.max(debut, H0 * 60)) / 60 * PX - 2;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`b-ev ${c.statut}`}
                  style={{
                    top: top(debut),
                    height: Math.max(34, h),
                    left: `calc(${(lane / lanes) * 100}% + 4px)`,
                    width: `calc(${100 / lanes}% - 8px)`,
                    right: "auto",
                  }}
                  title={`${nomClient(c.client)} · ${c.depart} → ${c.arrivee}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(c);
                  }}
                >
                  <b>
                    {heure(c.dateHeure)}
                    {c.montant != null ? ` · ${eur(c.montant)}` : ""}
                  </b>
                  {nomClient(c.client)}
                  <br />
                  {c.arrivee}
                </button>
              );
            })}
            {j === aujourdhui && nowMin != null && nowMin >= H0 * 60 ? <div className="b-now" style={{ top: top(nowMin) }} /> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function Mois({
  jours,
  reference,
  aujourdhui,
  parJour,
  lien,
}: {
  jours: string[];
  reference: string;
  aujourdhui: string;
  parJour: Map<string, CourseDTO[]>;
  lien: (d: string, v?: "semaine" | "mois") => string;
}) {
  const couleur: Record<string, string> = {
    CONFIRMEE: "var(--b-green)",
    EN_ATTENTE: "var(--b-brass)",
    TERMINEE: "var(--b-ink-3)",
  };
  return (
    <div className="b-month">
      {JOURS_COURT.map((j) => (
        <div key={j} className="mh">
          {j}
        </div>
      ))}
      {jours.map((j) => {
        const cs = (parJour.get(j) ?? [])
          .filter((c) => c.statut !== "ANNULEE")
          .sort((a, b) => a.dateHeure.localeCompare(b.dateHeure));
        const hors = j.slice(0, 7) !== reference.slice(0, 7);
        return (
          <Link
            key={j}
            href={lien(j, "semaine")}
            className={`mc ${hors ? "out" : ""} ${j === aujourdhui ? "today" : ""}`}
            aria-label={`Semaine du ${Number(j.slice(8))} ${MOIS_COURT[Number(j.slice(5, 7)) - 1]}`}
          >
            <span className="d">{Number(j.slice(8))}</span>
            {cs.length ? <span className="tot num">{eur(cs.reduce((s, c) => s + (c.montant ?? 0), 0))}</span> : null}
            {cs.slice(0, 3).map((c) => (
              <div key={c.id} className="it" style={{ borderColor: couleur[c.statut] }}>
                {heure(c.dateHeure)} {nomClient(c.client)}
              </div>
            ))}
            {cs.length > 3 ? <div style={{ color: "var(--b-ink-3)", marginTop: 2 }}>+{cs.length - 3} autres</div> : null}
          </Link>
        );
      })}
    </div>
  );
}
