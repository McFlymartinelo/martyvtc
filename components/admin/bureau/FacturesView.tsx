"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { eur, heure, jourCourt } from "@/components/admin/bureau/format";
import type { Facturation } from "@/lib/reglages-shared";
import { nomClient, type CourseDTO } from "@/lib/admin-courses-shared";
import { CHIP_FACTURE, ETATS_FACTURE, type EtatFacture, type FactureDTO } from "@/lib/factures-shared";
import { facturerCourses } from "@/app/admin/factures/actions";

export function FactureChip({ f }: { f: Pick<FactureDTO, "etat"> }) {
  return <span className={`b-chip ${CHIP_FACTURE[f.etat]}`}>{ETATS_FACTURE[f.etat]}</span>;
}

const FILTRES = [
  ["afacturer", "À facturer"],
  ["toutes", "Toutes"],
  ["impayees", "À encaisser"],
  ["EN_RETARD", "En retard"],
  ["PAYEE", "Payées"],
  ["AVOIR", "Avoirs"],
] as const;
type Filtre = (typeof FILTRES)[number][0];

export function FacturesView({
  factures,
  aFacturer,
  adresses,
  preselection,
  delais,
}: {
  factures: FactureDTO[];
  aFacturer: CourseDTO[];
  adresses: Record<string, string | null>;
  preselection?: string;
  /** Délais de paiement par défaut (réglages). */
  delais: Facturation;
}) {
  const router = useRouter();
  const [filtre, setFiltre] = useState<Filtre>(preselection || (aFacturer.length && !factures.length) ? "afacturer" : "toutes");
  const [q, setQ] = useState("");
  const [creation, setCreation] = useState<{ clientId: string; ids: string[] } | null>(null);

  // « Facturer » depuis la fiche d'une course : on ouvre directement la création
  useEffect(() => {
    if (!preselection) return;
    const c = aFacturer.find((x) => x.id === preselection);
    if (c) setCreation({ clientId: c.client.id, ids: [c.id] });
  }, [preselection, aFacturer]);

  const mois = new Date().toISOString().slice(0, 7);
  const kpi = useMemo(() => {
    const factureesMois = factures.filter((f) => f.emiseLe.slice(0, 7) === mois);
    const impayees = factures.filter((f) => f.reste > 0);
    const retard = factures.filter((f) => f.etat === "EN_RETARD");
    return {
      factureMois: factureesMois.reduce((s, f) => s + f.totalCents, 0),
      nbMois: factureesMois.filter((f) => f.type === "FACTURE").length,
      aEncaisser: impayees.reduce((s, f) => s + f.reste, 0),
      nbImpayees: impayees.length,
      retard: retard.reduce((s, f) => s + f.reste, 0),
      nbRetard: retard.length,
      aFacturer: aFacturer.reduce((s, c) => s + (c.montant ?? 0), 0),
    };
  }, [factures, aFacturer, mois]);

  const parClient = useMemo(() => {
    const m = new Map<string, CourseDTO[]>();
    for (const c of aFacturer) m.set(c.client.id, [...(m.get(c.client.id) ?? []), c]);
    return Array.from(m.values()).sort((a, b) => b.length - a.length);
  }, [aFacturer]);

  const liste = factures.filter((f) => {
    if (filtre === "impayees" && f.reste <= 0) return false;
    if ((filtre === "EN_RETARD" || filtre === "PAYEE" || filtre === "AVOIR") && f.etat !== (filtre as EtatFacture)) return false;
    if (!q.trim()) return true;
    return `${f.reference} ${f.clientNom} ${f.clientSociete ?? ""}`.toLowerCase().includes(q.trim().toLowerCase());
  });

  return (
    <>
      <PageHead title={<>Les <i>factures</i></>} />
      <div className="b-page">
        <div className="b-kpis">
          <button type="button" className="b-card b-kpi" style={{ textAlign: "left", cursor: "pointer" }} onClick={() => setFiltre("afacturer")}>
            <span>À facturer</span>
            <b>{eur(kpi.aFacturer)}</b>
            <small>{aFacturer.length} course(s) terminée(s) sans facture</small>
          </button>
          <button type="button" className="b-card b-kpi" style={{ textAlign: "left", cursor: "pointer" }} onClick={() => setFiltre("impayees")}>
            <span>À encaisser</span>
            <b>{eur(kpi.aEncaisser)}</b>
            <small>{kpi.nbImpayees} facture(s) non soldée(s)</small>
          </button>
          <button type="button" className="b-card b-kpi" style={{ textAlign: "left", cursor: "pointer" }} onClick={() => setFiltre("EN_RETARD")}>
            <span>En retard</span>
            <b className={kpi.retard ? "b-down" : ""}>{eur(kpi.retard)}</b>
            <small>{kpi.nbRetard ? `${kpi.nbRetard} facture(s) à relancer` : "aucun retard"}</small>
          </button>
          <div className="b-card b-kpi">
            <span>Facturé ce mois</span>
            <b>{eur(kpi.factureMois)}</b>
            <small>{kpi.nbMois} facture(s), avoirs déduits</small>
          </div>
        </div>

        <div className="b-toolbar">
          <div className="b-seg" role="tablist" aria-label="Filtrer les factures">
            {FILTRES.map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={filtre === k} className={filtre === k ? "on" : ""} onClick={() => setFiltre(k)}>
                {l}
                {k === "afacturer" && aFacturer.length ? ` (${aFacturer.length})` : ""}
              </button>
            ))}
          </div>
          {filtre !== "afacturer" ? (
            <input className="b-input" placeholder="N°, client, société…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
          ) : null}
        </div>

        {filtre === "afacturer" ? (
          parClient.length ? (
            <div className="b-card">
              <div className="b-scroll-x">
                <table className="b-table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Courses terminées</th>
                      <th className="r">Montant</th>
                      <th className="r">Déjà réglé</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {parClient.map((cs) => {
                      const c0 = cs[0];
                      return (
                        <tr key={c0.client.id}>
                          <td>
                            {nomClient(c0.client)}
                            <small>{c0.client.societe ?? c0.client.email ?? c0.client.telephone ?? ""}</small>
                          </td>
                          <td>
                            {cs.length} course{cs.length > 1 ? "s" : ""}
                            <small>
                              du {jourCourt(cs[0].dateHeure)}
                              {cs.length > 1 ? ` au ${jourCourt(cs[cs.length - 1].dateHeure)}` : ""}
                            </small>
                          </td>
                          <td className="r num">{eur(cs.reduce((s, c) => s + (c.montant ?? 0), 0))}</td>
                          <td className="r num">{eur(cs.reduce((s, c) => s + Math.min(c.paye, c.montant ?? 0), 0))}</td>
                          <td className="r">
                            <button type="button" className="b-btn sm" onClick={() => setCreation({ clientId: c0.client.id, ids: cs.map((c) => c.id) })}>
                              Facturer…
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="b-card">
              <div className="b-empty">Toutes les courses terminées sont facturées.</div>
            </div>
          )
        ) : (
          <div className="b-card">
            {liste.length ? (
              <div className="b-scroll-x">
                <table className="b-table">
                  <thead>
                    <tr>
                      <th>N°</th>
                      <th>Émise le</th>
                      <th>Client</th>
                      <th>Échéance</th>
                      <th className="r">Montant TTC</th>
                      <th className="r">Reste dû</th>
                      <th>État</th>
                    </tr>
                  </thead>
                  <tbody>
                    {liste.map((f) => {
                      const ouvrir = () => router.push(`/admin/factures/${f.id}`);
                      return (
                        <tr key={f.id} className="click" tabIndex={0} onClick={ouvrir} onKeyDown={(e) => e.key === "Enter" && ouvrir()}>
                          <td className="num">{f.reference}</td>
                          <td>{jourCourt(f.emiseLe)}</td>
                          <td>
                            {f.clientSociete ?? f.clientNom}
                            <small>{f.clientSociete ? f.clientNom : f.clientEmail ?? ""}</small>
                          </td>
                          <td className={f.etat === "EN_RETARD" ? "b-down" : ""}>{f.type === "AVOIR" ? "—" : jourCourt(f.echeance)}</td>
                          <td className="r num">{eur(f.totalCents)}</td>
                          <td className={`r num ${f.etat === "EN_RETARD" ? "b-down" : ""}`}>{f.reste ? eur(f.reste) : "—"}</td>
                          <td>
                            <FactureChip f={f} />
                            {f.avoir ? <small>par {f.avoir.reference}</small> : f.origine ? <small>annule {f.origine.reference}</small> : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="b-table-foot">
                  {liste.length} pièce{liste.length > 1 ? "s" : ""} · {eur(liste.reduce((s, f) => s + f.totalCents, 0))}
                </div>
              </div>
            ) : (
              <div className="b-empty">{factures.length ? "Aucune facture dans cette vue." : "Pas encore de facture. Les courses terminées attendent dans « À facturer »."}</div>
            )}
          </div>
        )}
      </div>

      {creation ? (
        <Creation
          key={creation.clientId}
          courses={aFacturer.filter((c) => c.client.id === creation.clientId)}
          preselection={creation.ids}
          adresse={adresses[creation.clientId] ?? ""}
          delais={delais}
          onClose={() => setCreation(null)}
        />
      ) : null}
    </>
  );
}

function Creation({
  courses,
  preselection,
  adresse,
  delais: facturation,
  onClose,
}: {
  courses: CourseDTO[];
  preselection: string[];
  adresse: string;
  delais: Facturation;
  onClose: () => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const client = courses[0]?.client;
  const [ids, setIds] = useState<string[]>(preselection);
  const [nom, setNom] = useState(client?.name ?? "");
  const [societe, setSociete] = useState(client?.societe ?? "");
  const [adr, setAdr] = useState(adresse);
  const [delai, setDelai] = useState(String(client?.societe ? facturation.delaiProJours : facturation.delaiParticulierJours));
  const [mention, setMention] = useState("");
  const choisies = courses.filter((c) => ids.includes(c.id));
  const total = choisies.reduce((s, c) => s + (c.montant ?? 0), 0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!client) return null;
  const emettre = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(undefined);
      const res = await facturerCourses({ courseIds: ids, clientNom: nom, clientSociete: societe, clientAdresse: adr, delaiJours: Number(delai) || 0, mention });
      if (!res.ok) return setError(res.error);
      router.push(`/admin/factures/${res.id}`);
      router.refresh();
    });
  };

  return (
    <>
      <div className="b-scrim" onClick={onClose} aria-hidden />
      <form className="b-drawer" role="dialog" aria-modal="true" aria-labelledby="fc-titre" onSubmit={emettre}>
        <div className="b-drawer-h">
          <h3 id="fc-titre">Nouvelle facture</h3>
          <button type="button" className="b-x" aria-label="Fermer" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="b-drawer-b b-fg">
          <div className="b-sect">Courses à facturer</div>
          <div className="b-checklist">
            {courses.map((c) => (
              <label key={c.id} className="b-check b-check-row">
                <input
                  type="checkbox"
                  checked={ids.includes(c.id)}
                  onChange={(e) => setIds(e.target.checked ? [...ids, c.id] : ids.filter((x) => x !== c.id))}
                />
                <span style={{ flex: 1 }}>
                  Bon n° {c.numero} · {jourCourt(c.dateHeure)} à {heure(c.dateHeure)}
                  <small>
                    {c.depart.split(",")[0]} → {c.arrivee.split(",")[0]}
                  </small>
                </span>
                <span className="num">{eur(c.montant ?? 0)}</span>
              </label>
            ))}
          </div>

          <div className="b-sect">Facturé à</div>
          <div className="b-fg c2">
            <div className="b-f">
              <label htmlFor="fc-nom">Nom</label>
              <input id="fc-nom" value={nom} onChange={(e) => setNom(e.target.value)} required />
            </div>
            <div className="b-f">
              <label htmlFor="fc-soc">Société (client pro)</label>
              <input
                id="fc-soc"
                value={societe}
                onChange={(e) => {
                  setSociete(e.target.value);
                  if (e.target.value && delai === String(facturation.delaiParticulierJours)) setDelai(String(facturation.delaiProJours));
                }}
              />
            </div>
          </div>
          <div className="b-f">
            <label htmlFor="fc-adr">Adresse de facturation</label>
            <textarea id="fc-adr" rows={3} value={adr} onChange={(e) => setAdr(e.target.value)} placeholder={"12 rue de l’Exemple\n75008 Paris"} />
            <span className="hint">Obligatoire pour un client professionnel. Gardée pour les prochaines factures.</span>
          </div>
          <div className="b-fg c2">
            <div className="b-f">
              <label htmlFor="fc-delai">Délai de paiement</label>
              <select id="fc-delai" value={delai} onChange={(e) => setDelai(e.target.value)}>
                {Array.from(new Set([0, 15, 30, 45, facturation.delaiParticulierJours, facturation.delaiProJours]))
                  .sort((a, b) => a - b)
                  .map((j) => (
                    <option key={j} value={j}>
                      {j ? `${j} jours` : "À réception"}
                    </option>
                  ))}
              </select>
            </div>
          </div>
          <div className="b-f">
            <label htmlFor="fc-mention">Mention (facultatif)</label>
            <input id="fc-mention" value={mention} onChange={(e) => setMention(e.target.value)} placeholder="Ex. Référence de commande, centre de coût…" />
            {societe ? <span className="hint">Les mentions de pénalités de retard pour les professionnels sont ajoutées automatiquement.</span> : null}
          </div>
          <p className="b-note">Une facture émise ne se modifie plus et garde son numéro. Pour la corriger, on l’annule par un avoir.</p>
          {error ? (
            <div className="b-error" role="alert">
              {error}
            </div>
          ) : null}
        </div>
        <div className="b-drawer-f">
          <button type="button" className="b-btn ghost" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="b-btn" disabled={pending || !ids.length || (!!societe && !adr.trim())}>
            {pending ? "…" : `Émettre la facture (${eur(total)})`}
          </button>
        </div>
      </form>
    </>
  );
}

export function LienFacture({ id, reference }: { id: string; reference: string }) {
  return <Link href={`/admin/factures/${id}`}>{reference}</Link>;
}
