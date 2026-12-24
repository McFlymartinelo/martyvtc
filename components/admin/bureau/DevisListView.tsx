"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { eur, jourCourt } from "@/components/admin/bureau/format";
import { nomClient } from "@/lib/admin-courses-shared";
import { STATUTS_DEVIS, convertible, statutAffiche, type DevisDTO, type StatutDevisAffiche } from "@/lib/devis-shared";

const CHIP: Record<StatutDevisAffiche, string> = {
  BROUILLON: "TERMINEE",
  ENVOYE: "EN_ATTENTE",
  ACCEPTE: "CONFIRMEE",
  REFUSE: "ANNULEE",
  EXPIRE: "ANNULEE",
};

export function DevisChip({ devis }: { devis: Pick<DevisDTO, "statut" | "expireLe"> }) {
  const s = statutAffiche(devis);
  return <span className={`b-chip ${CHIP[s]}`}>{STATUTS_DEVIS[s]}</span>;
}

const FILTRES = [
  ["tous", "Tous"],
  ["BROUILLON", "Brouillons"],
  ["ENVOYE", "En attente"],
  ["ACCEPTE", "Acceptés"],
  ["REFUSE", "Refusés"],
  ["EXPIRE", "Expirés"],
] as const;
type Filtre = (typeof FILTRES)[number][0];

export function DevisListView({ devis }: { devis: DevisDTO[] }) {
  const router = useRouter();
  const [filtre, setFiltre] = useState<Filtre>("tous");
  const [q, setQ] = useState("");

  const kpi = useMemo(() => {
    const par = (s: StatutDevisAffiche) => devis.filter((d) => statutAffiche(d) === s);
    const somme = (l: DevisDTO[]) => l.reduce((t, d) => t + d.totalCents, 0);
    const acceptes = par("ACCEPTE");
    const tranches = acceptes.length + par("REFUSE").length + par("EXPIRE").length;
    return {
      attente: par("ENVOYE"),
      brouillons: par("BROUILLON"),
      acceptes,
      aConvertir: acceptes.filter(convertible),
      taux: tranches ? Math.round((acceptes.length / tranches) * 100) : null,
      somme,
    };
  }, [devis]);

  const liste = devis.filter((d) => {
    if (filtre !== "tous" && statutAffiche(d) !== filtre) return false;
    if (!q.trim()) return true;
    const t = `${d.reference} ${nomClient(d.client)} ${d.client.societe ?? ""} ${d.objet ?? ""} ${d.depart ?? ""} ${d.arrivee ?? ""}`.toLowerCase();
    return t.includes(q.trim().toLowerCase());
  });

  return (
    <>
      <PageHead title={<>Les <i>devis</i></>}>
        <Link className="b-btn line" href="/admin/carte">
          Chiffrer sur la carte
        </Link>
        <Link className="b-btn" href="/admin/devis/nouveau">
          + Nouveau devis
        </Link>
      </PageHead>
      <div className="b-page">
        <div className="b-kpis">
          <button type="button" className="b-card b-kpi" style={{ textAlign: "left", cursor: "pointer" }} onClick={() => setFiltre("ENVOYE")}>
            <span>En attente de réponse</span>
            <b>{eur(kpi.somme(kpi.attente))}</b>
            <small>{kpi.attente.length} devis envoyé(s)</small>
          </button>
          <button type="button" className="b-card b-kpi" style={{ textAlign: "left", cursor: "pointer" }} onClick={() => setFiltre("BROUILLON")}>
            <span>Brouillons</span>
            <b>{eur(kpi.somme(kpi.brouillons))}</b>
            <small>{kpi.brouillons.length} à finaliser</small>
          </button>
          <button type="button" className="b-card b-kpi" style={{ textAlign: "left", cursor: "pointer" }} onClick={() => setFiltre("ACCEPTE")}>
            <span>Acceptés</span>
            <b>{eur(kpi.somme(kpi.acceptes))}</b>
            <small>
              {kpi.acceptes.length} devis
              {kpi.aConvertir.length ? <span className="b-down"> · {kpi.aConvertir.length} à convertir en course</span> : null}
            </small>
          </button>
          <div className="b-card b-kpi">
            <span>Taux de transformation</span>
            <b>{kpi.taux == null ? "—" : `${kpi.taux} %`}</b>
            <small>sur les devis acceptés, refusés ou expirés</small>
          </div>
        </div>

        <div className="b-toolbar">
          <div className="b-seg" role="tablist" aria-label="Filtrer les devis">
            {FILTRES.map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={filtre === k} className={filtre === k ? "on" : ""} onClick={() => setFiltre(k)}>
                {l}
              </button>
            ))}
          </div>
          <input className="b-input" placeholder="N°, client, objet, adresse…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
        </div>

        <div className="b-card">
          {liste.length ? (
            <div className="b-scroll-x">
              <table className="b-table">
                <thead>
                  <tr>
                    <th>N°</th>
                    <th>Créé le</th>
                    <th>Client</th>
                    <th>Objet</th>
                    <th>Validité</th>
                    <th className="r">Montant TTC</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {liste.map((d) => {
                    const s = statutAffiche(d);
                    const ouvrir = () => router.push(`/admin/devis/${d.id}`);
                    return (
                      <tr key={d.id} className="click" tabIndex={0} onClick={ouvrir} onKeyDown={(e) => e.key === "Enter" && ouvrir()}>
                        <td className="num">{d.reference}</td>
                        <td>{jourCourt(d.createdAt)}</td>
                        <td>
                          {nomClient(d.client)}
                          <small>{d.client.societe ?? d.client.telephone ?? d.client.email ?? ""}</small>
                        </td>
                        <td>
                          {d.objet ?? (d.depart ? `${d.depart.split(",")[0]} → ${(d.arrivee ?? "").split(",")[0]}` : "—")}
                          {d.dateHeure ? <small>pour le {jourCourt(d.dateHeure)}</small> : null}
                        </td>
                        <td className={s === "EXPIRE" ? "b-down" : ""}>
                          {s === "ACCEPTE" || s === "REFUSE" ? (
                            d.reponduLe ? (
                              <>répondu le {jourCourt(d.reponduLe)}</>
                            ) : (
                              "—"
                            )
                          ) : (
                            <>
                              {s === "EXPIRE" ? "expiré le " : "jusqu’au "}
                              {jourCourt(d.expireLe)}
                            </>
                          )}
                        </td>
                        <td className="r num">{eur(d.totalCents)}</td>
                        <td>
                          <DevisChip devis={d} />
                          {d.reservation ? <small>course n° {d.reservation.numero}</small> : convertible(d) ? <small className="b-down">à convertir</small> : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="b-table-foot">
                {liste.length} devis · {eur(liste.reduce((t, d) => t + d.totalCents, 0))}
              </div>
            </div>
          ) : (
            <div className="b-empty">
              {devis.length ? "Aucun devis dans cette vue." : "Pas encore de devis. Chiffrez un trajet sur la carte, puis « Faire un devis »."}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
