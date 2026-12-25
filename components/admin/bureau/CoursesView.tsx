"use client";

import { useMemo, useState } from "react";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { CourseDrawer, StatutChip, type DrawerState } from "@/components/admin/bureau/CourseDrawer";
import { eur, heure, jourCourt } from "@/components/admin/bureau/format";
import { MODES, STATUTS, TYPES, nomClient, resteDu, type ClientMini, type CourseDTO } from "@/lib/admin-courses-shared";

const FILTRES = [
  ["avenir", "À venir"],
  ["attente", "À confirmer"],
  ["passees", "Terminées"],
  ["impayees", "Non soldées"],
  ["annulees", "Annulées"],
  ["toutes", "Toutes"],
] as const;
type Filtre = (typeof FILTRES)[number][0];

/** Garde la fiche ouverte synchronisée avec les données rafraîchies par le serveur. */
export function useDrawer(courses: CourseDTO[]) {
  const [state, setState] = useState<DrawerState>(null);
  const fresh: DrawerState =
    state && "course" in state ? { ...state, course: courses.find((c) => c.id === state.course.id) ?? state.course } : state;
  return [fresh, setState] as const;
}

export function CoursesView({
  courses,
  clients,
  ouvrir,
}: {
  courses: CourseDTO[];
  clients: ClientMini[];
  ouvrir?: string;
}) {
  const [filtre, setFiltre] = useState<Filtre>("avenir");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [drawer, setDrawer] = useDrawer(courses);
  const [initial] = useState(() => courses.find((c) => c.id === ouvrir));
  const [opened, setOpened] = useState(false);
  if (initial && !opened) {
    setOpened(true);
    setDrawer({ mode: "voir", course: initial });
  }

  const debutJour = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  const liste = useMemo(() => {
    const s = q.trim().toLowerCase();
    const l = courses.filter((c) => {
      const t = new Date(c.dateHeure).getTime();
      const ok =
        filtre === "avenir"
          ? t >= debutJour && (c.statut === "EN_ATTENTE" || c.statut === "CONFIRMEE")
          : filtre === "attente"
            ? c.statut === "EN_ATTENTE"
            : filtre === "passees"
              ? c.statut === "TERMINEE"
              : filtre === "impayees"
                ? c.statut === "TERMINEE" && resteDu(c) > 0
                : filtre === "annulees"
                  ? c.statut === "ANNULEE"
                  : true;
      if (!ok || (type && c.typeCourse !== type)) return false;
      if (!s) return true;
      return [String(c.numero), c.depart, c.arrivee, c.numeroVol, nomClient(c.client), c.client.societe, c.client.telephone]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(s));
    });
    const asc = filtre === "avenir" || filtre === "attente";
    return asc ? l : [...l].reverse();
  }, [courses, filtre, type, q, debutJour]);

  // chiffres du mois en cours (heure locale du navigateur, suffisant pour un résumé)
  const kpi = useMemo(() => {
    const now = new Date();
    const debutMois = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const mois = courses.filter((c) => c.statut !== "ANNULEE" && new Date(c.dateHeure).getTime() >= debutMois);
    const faites = mois.filter((c) => new Date(c.dateHeure) <= now);
    const ca = faites.reduce((s, c) => s + (c.montant ?? 0), 0);
    const prevu = mois.filter((c) => new Date(c.dateHeure) > now).reduce((s, c) => s + (c.montant ?? 0), 0);
    const aEnc = courses.filter((c) => c.statut === "TERMINEE").reduce((s, c) => s + resteDu(c), 0);
    return {
      ca,
      prevu,
      nb: faites.length,
      km: faites.reduce((s, c) => s + (c.kilometres ?? 0), 0),
      attente: courses.filter((c) => c.statut === "EN_ATTENTE").length,
      aEnc,
      nbImp: courses.filter((c) => c.statut === "TERMINEE" && resteDu(c) > 0).length,
    };
  }, [courses]);

  const total = liste.filter((c) => c.statut !== "ANNULEE").reduce((s, c) => s + (c.montant ?? 0), 0);

  const exporter = () => {
    const rows = [
      ["N°", "Date", "Heure", "Client", "Société", "Téléphone", "Départ", "Arrivée", "Type", "Km", "Prix TTC", "Réglé", "Modes", "Statut"],
      ...liste.map((c) => [
        c.numero,
        jourCourt(c.dateHeure),
        heure(c.dateHeure),
        nomClient(c.client),
        c.client.societe ?? "",
        c.client.telephone ?? "",
        c.depart,
        c.arrivee,
        TYPES[c.typeCourse] ?? c.typeCourse,
        c.kilometres ?? "",
        ((c.montant ?? 0) / 100).toFixed(2).replace(".", ","),
        (c.paye / 100).toFixed(2).replace(".", ","),
        c.modesPaiement.map((m) => MODES[m] ?? m).join(" + "),
        STATUTS[c.statut],
      ]),
    ];
    const csv = "\ufeff" + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `courses-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <>
      <PageHead title={<>Les <i>courses</i></>}>
        <button type="button" className="b-btn" onClick={() => setDrawer({ mode: "creer" })}>
          + Nouvelle course
        </button>
      </PageHead>
      <div className="b-page">
        <div className="b-kpis">
          <div className="b-card b-kpi">
            <span>Chiffre d’affaires du mois</span>
            <b>{eur(kpi.ca)}</b>
            <small>+ {eur(kpi.prevu)} déjà réservés</small>
          </div>
          <div className="b-card b-kpi">
            <span>Courses réalisées ce mois</span>
            <b>{kpi.nb}</b>
            <small>
              panier moyen {eur(kpi.nb ? Math.round(kpi.ca / kpi.nb) : 0)}
              {kpi.km ? ` · ${kpi.km} km` : ""}
            </small>
          </div>
          <button type="button" className="b-card b-kpi" style={{ textAlign: "left", cursor: "pointer" }} onClick={() => setFiltre("attente")}>
            <span>À confirmer</span>
            <b>{kpi.attente}</b>
            <small>demandes en attente de réponse</small>
          </button>
          <button type="button" className="b-card b-kpi" style={{ textAlign: "left", cursor: "pointer" }} onClick={() => setFiltre("impayees")}>
            <span>À encaisser</span>
            <b className={kpi.aEnc ? "b-down" : ""}>{eur(kpi.aEnc)}</b>
            <small>{kpi.nbImp} course(s) terminée(s) non soldée(s)</small>
          </button>
        </div>

        <div className="b-toolbar">
          <div className="b-seg" role="tablist" aria-label="Filtrer les courses">
            {FILTRES.map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={filtre === k} className={filtre === k ? "on" : ""} onClick={() => setFiltre(k)}>
                {l}
              </button>
            ))}
          </div>
          <select className="b-input" value={type} onChange={(e) => setType(e.target.value)} aria-label="Type de course">
            <option value="">Tous les types</option>
            {Object.entries(TYPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input className="b-input" placeholder="Client, adresse, vol, n°…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
          <span className="spacer" />
          <button type="button" className="b-btn ghost sm" onClick={exporter} disabled={!liste.length}>
            Exporter CSV
          </button>
        </div>

        <div className="b-card">
          {liste.length ? (
            <div className="b-scroll-x">
              <table className="b-table">
                <thead>
                  <tr>
                    <th>N°</th>
                    <th>Date</th>
                    <th>Client</th>
                    <th>Trajet</th>
                    <th>Type</th>
                    <th className="r">Prix</th>
                    <th className="r">Reste dû</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {liste.map((c) => {
                    const reste = resteDu(c);
                    return (
                      <tr
                        key={c.id}
                        className="click"
                        tabIndex={0}
                        onClick={() => setDrawer({ mode: "voir", course: c })}
                        onKeyDown={(e) => e.key === "Enter" && setDrawer({ mode: "voir", course: c })}
                      >
                        <td className="num">{c.numero}</td>
                        <td>
                          {jourCourt(c.dateHeure)}
                          <small>{heure(c.dateHeure)}</small>
                        </td>
                        <td>
                          {nomClient(c.client)}
                          <small>{c.client.societe ?? c.client.telephone ?? ""}</small>
                        </td>
                        <td>
                          {c.depart}
                          <small>→ {c.arrivee}</small>
                        </td>
                        <td>
                          {TYPES[c.typeCourse] ?? c.typeCourse}
                          {c.numeroVol ? <small>vol {c.numeroVol}</small> : null}
                        </td>
                        <td className="r num">{c.montant != null ? eur(c.montant) : "—"}</td>
                        <td className={`r num ${reste && c.statut === "TERMINEE" ? "b-down" : ""}`}>{reste ? eur(reste) : "—"}</td>
                        <td>
                          <StatutChip course={c} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="b-table-foot">
                {liste.length} course{liste.length > 1 ? "s" : ""} · {eur(total)}
              </div>
            </div>
          ) : (
            <div className="b-empty">Aucune course dans cette vue.</div>
          )}
        </div>
      </div>
      <CourseDrawer state={drawer} clients={clients} onChange={setDrawer} />
    </>
  );
}
