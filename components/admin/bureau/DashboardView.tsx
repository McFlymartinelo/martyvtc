"use client";

import { useState } from "react";
import Link from "next/link";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { CourseDrawer, StatutChip } from "@/components/admin/bureau/CourseDrawer";
import { useDrawer } from "@/components/admin/bureau/CoursesView";
import { eur, heure, jourCourt, jourLong } from "@/components/admin/bureau/format";
import { TYPES, nomClient, type CourseDTO } from "@/lib/admin-courses-shared";
import { libelleJour, MOIS_LONG } from "@/lib/admin-agenda";
import type { BureauDashboard, Repartition } from "@/lib/admin-dashboard";

export function DashboardView({ data, prenom }: { data: BureauDashboard; prenom: string }) {
  const [drawer, setDrawer] = useDrawer(data.courses);
  const ouvrir = (id: string) => {
    const c = data.courses.find((x) => x.id === id);
    if (c) setDrawer({ mode: "voir", course: c });
  };
  const k = data.kpis;
  const evol = k.caPrec ? Math.round(((k.ca - k.caPrec) / k.caPrec) * 100) : null;
  const moisNom = MOIS_LONG[Number(data.aujourdhui.slice(5, 7)) - 1];
  const n = data.duJour.length;

  return (
    <>
      <PageHead title="Tableau de bord">
        <Link className="b-btn line" href="/admin/agenda">
          Agenda
        </Link>
        <button type="button" className="b-btn" onClick={() => setDrawer({ mode: "creer" })}>
          + Nouvelle course
        </button>
      </PageHead>
      <div className="b-page">
        <p className="b-lede">
          Bonjour {prenom}. Nous sommes {jourLong(`${data.aujourdhui}T12:00:00Z`)},{" "}
          {n ? `vous avez ${n} course${n > 1 ? "s" : ""} aujourd’hui.` : "aucune course aujourd’hui."}
        </p>

        <div className="b-kpis">
          <div className="b-card b-kpi">
            <span>Chiffre d’affaires, {moisNom}</span>
            <b>{eur(k.ca)}</b>
            <small>
              {evol != null ? (
                <>
                  <span className={evol >= 0 ? "b-up" : "b-down"}>
                    {evol >= 0 ? "+" : ""}
                    {evol} %
                  </span>{" "}
                  vs le mois dernier à date ·{" "}
                </>
              ) : null}
              + {eur(k.prevu)} réservés
            </small>
          </div>
          <div className="b-card b-kpi">
            <span>Courses réalisées ce mois</span>
            <b>{k.nbRealisees}</b>
            <small>
              panier moyen {eur(k.nbRealisees ? Math.round(k.ca / k.nbRealisees) : 0)}
              {k.km ? ` · ${k.km} km` : ""}
            </small>
          </div>
          <Link href="/admin/courses" className="b-card b-kpi" style={{ textDecoration: "none" }}>
            <span>À encaisser</span>
            <b className={k.aEncaisser ? "b-down" : ""}>{eur(k.aEncaisser)}</b>
            <small>
              {k.nbImpayees ? `${k.nbImpayees} course(s) terminée(s) non soldée(s)` : "tout est soldé"}
            </small>
          </Link>
          <Link href="/admin/agenda" className="b-card b-kpi" style={{ textDecoration: "none" }}>
            <span>7 prochains jours</span>
            <b>{k.semaineNb} course{k.semaineNb > 1 ? "s" : ""}</b>
            <small>
              {eur(k.semaineMontant)} réservés · {k.creneaux7j} créneau{k.creneaux7j > 1 ? "x" : ""} ouvert{k.creneaux7j > 1 ? "s" : ""}
            </small>
          </Link>
        </div>

        <div className="b-grid main">
          <section className="b-card" aria-labelledby="t-route">
            <div className="b-card-h">
              <h3 id="t-route">Feuille de route du jour</h3>
              <small>{jourCourt(`${data.aujourdhui}T12:00:00Z`)}</small>
            </div>
            <div className="b-card-b" style={{ paddingTop: 4, paddingBottom: 4 }}>
              {n ? (
                data.duJour.map((c) => <Course key={c.id} c={c} onOpen={() => ouvrir(c.id)} />)
              ) : (
                <div className="b-empty">Pas de course aujourd’hui.</div>
              )}
            </div>
          </section>
          <section className="b-card" aria-labelledby="t-traiter">
            <div className="b-card-h">
              <h3 id="t-traiter">À traiter</h3>
              <small>
                {data.aTraiter.length} point{data.aTraiter.length > 1 ? "s" : ""}
              </small>
            </div>
            <div className="b-card-b" style={{ paddingTop: 4, paddingBottom: 4 }}>
              {data.aTraiter.length ? (
                data.aTraiter.slice(0, 12).map((a, i) =>
                  a.href ? (
                    <Link key={i} href={a.href} className="b-alert">
                      <span className={`dot ${a.ton}`} aria-hidden />
                      <span>
                        <b style={{ fontWeight: 600 }}>{a.texte}</b>
                        {a.detail ? <small>{a.detail}</small> : null}
                      </span>
                    </Link>
                  ) : (
                    <button key={i} type="button" className="b-alert" onClick={() => a.courseId && ouvrir(a.courseId)}>
                      <span className={`dot ${a.ton}`} aria-hidden />
                      <span>
                        {a.texte}
                        {a.detail ? <small>{a.detail}</small> : null}
                      </span>
                    </button>
                  ),
                )
              ) : (
                <div className="b-empty">Rien en attente. Tout est à jour.</div>
              )}
              {data.aTraiter.length > 12 ? (
                <p style={{ fontSize: 13, color: "var(--b-ink-3)", padding: "8px 0" }}>
                  et {data.aTraiter.length - 12} autre(s) dans <Link href="/admin/courses">Courses</Link>
                </p>
              ) : null}
            </div>
          </section>
        </div>

        <div className="b-grid main">
          <section className="b-card" aria-labelledby="t-ca">
            <div className="b-card-h">
              <h3 id="t-ca">Chiffre d’affaires par semaine</h3>
              <small>12 dernières semaines, TTC, courses réalisées</small>
            </div>
            <div className="b-card-b">
              <Hebdo semaines={data.semaines} />
            </div>
          </section>
          <section className="b-card" aria-labelledby="t-next">
            <div className="b-card-h">
              <h3 id="t-next">Prochaines courses</h3>
              <Link href="/admin/agenda" style={{ fontSize: 13.5 }}>
                voir l’agenda
              </Link>
            </div>
            <div className="b-card-b" style={{ paddingTop: 4, paddingBottom: 4 }}>
              {data.prochaines.length ? (
                data.prochaines.map((c) => <Course key={c.id} c={c} jour onOpen={() => ouvrir(c.id)} />)
              ) : (
                <div className="b-empty">Rien de prévu après aujourd’hui.</div>
              )}
            </div>
          </section>
        </div>

        <div className="b-grid g3">
          <Repart titre="Par type de course" lignes={data.repartitions.types} total={data.repartitions.total} />
          <Repart titre="Meilleurs clients" lignes={data.repartitions.clients} total={data.repartitions.total} />
          <Repart titre="D’où viennent les courses" lignes={data.repartitions.sources} total={data.repartitions.total} />
        </div>
      </div>
      <CourseDrawer state={drawer} clients={data.clients} onChange={setDrawer} />
    </>
  );
}

function Course({ c, jour, onOpen }: { c: CourseDTO; jour?: boolean; onOpen: () => void }) {
  return (
    <button type="button" className="b-run" onClick={onOpen}>
      <span className="h">
        {heure(c.dateHeure)}
        {jour ? <small>{jourCourt(c.dateHeure)}</small> : null}
      </span>
      <span className="w">
        {c.depart} → {c.arrivee}
        <small>
          {nomClient(c.client)} · {TYPES[c.typeCourse] ?? c.typeCourse}
          {c.numeroVol ? ` · vol ${c.numeroVol}` : ""}
          {c.nombrePassagers > 1 ? ` · ${c.nombrePassagers} pers.` : ""}
        </small>
      </span>
      <span className="p">
        {c.montant != null ? eur(c.montant) : "—"}
        <div>
          <StatutChip course={c} />
        </div>
      </span>
    </button>
  );
}

function Repart({ titre, lignes, total }: { titre: string; lignes: Repartition; total: number }) {
  return (
    <section className="b-card">
      <div className="b-card-h">
        <h3>{titre}</h3>
        <small>90 jours</small>
      </div>
      <div className="b-card-b">
        {lignes.length ? (
          lignes.map((l) => (
            <div key={l.label} className="b-bar-row">
              <div>
                <span>{l.label}</span>
                <span className="num">
                  {eur(l.montant)} <span style={{ color: "var(--b-ink-3)" }}>· {Math.round((l.montant / Math.max(1, total)) * 100)} %</span>
                </span>
              </div>
              <div className="b-meter">
                <i style={{ width: `${(l.montant / Math.max(1, total)) * 100}%` }} />
              </div>
            </div>
          ))
        ) : (
          <div className="b-empty">Pas encore de données.</div>
        )}
      </div>
    </section>
  );
}

type Semaine = BureauDashboard["semaines"][number];

/** Barres simples : une seule série, la semaine en cours en laiton (incomplète). */
function Hebdo({ semaines }: { semaines: Semaine[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720;
  const H = 230;
  const pl = 46;
  const pb = 26;
  const pt = 10;
  const max = Math.max(...semaines.map((s) => s.montant), 1);
  const pas = max > 200000 ? 100000 : max > 50000 ? 25000 : 10000;
  const haut = Math.ceil(max / pas) * pas;
  const bw = (W - pl) / semaines.length;
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / haut);

  return (
    <div className="b-chart" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Chiffre d’affaires des 12 dernières semaines">
        {[0, 1, 2, 3, 4].map((i) => {
          const v = (haut * i) / 4;
          return (
            <g key={i}>
              <line x1={pl} x2={W} y1={y(v)} y2={y(v)} stroke={i ? "#E9E1D0" : "#6F6A5F"} strokeWidth={1} />
              <text x={pl - 8} y={y(v) + 4} textAnchor="end" fontSize={11.5} fill="#6F6A5F" style={{ fontVariantNumeric: "lining-nums" }}>
                {i ? `${(v / 100).toLocaleString("fr-FR")} €` : "0"}
              </text>
            </g>
          );
        })}
        {semaines.map((s, i) => {
          const x = pl + i * bw + 3;
          const w = bw - 6;
          const top = y(s.montant);
          const h = H - pb - top;
          const r = Math.min(4, h);
          return (
            <g key={s.debut}>
              {h > 0 ? (
                <path
                  d={`M${x},${H - pb} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${H - pb} Z`}
                  fill={s.enCours ? "#8C6A32" : "#173A2E"}
                  opacity={hover == null || hover === i ? 1 : 0.55}
                />
              ) : null}
              {i % 2 === 1 || s.enCours ? (
                <text x={x + w / 2} y={H - 8} textAnchor="middle" fontSize={11.5} fill="#6F6A5F" style={{ fontVariantNumeric: "lining-nums" }}>
                  {libelleJour(s.debut)}
                </text>
              ) : null}
              <rect x={pl + i * bw} y={pt} width={bw} height={H - pt - pb} fill="transparent" onMouseEnter={() => setHover(i)} />
            </g>
          );
        })}
      </svg>
      {hover != null ? (
        <div
          className="b-tip"
          style={{ left: `${((pl + hover * bw + bw / 2) / W) * 100}%`, top: `${(y(semaines[hover].montant) / H) * 100}%` }}
        >
          Semaine du {libelleJour(semaines[hover].debut)}
          {semaines[hover].enCours ? " (en cours)" : ""}
          <br />
          <b>{eur(semaines[hover].montant)}</b> · {semaines[hover].courses} course{semaines[hover].courses > 1 ? "s" : ""}
        </div>
      ) : null}
      <table className="b-sr">
        <caption>Chiffre d’affaires par semaine</caption>
        <tbody>
          {semaines.map((s) => (
            <tr key={s.debut}>
              <th scope="row">Semaine du {libelleJour(s.debut)}</th>
              <td>{eur(s.montant)}</td>
              <td>{s.courses} courses</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
