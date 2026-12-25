"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { eur, eur2, jourCourt } from "@/components/admin/bureau/format";
import { JustificatifField, type Fichier } from "@/components/admin/bureau/JustificatifField";
import { ymdInZone } from "@/lib/dates";
import {
  CATEGORIES,
  MODES_DEPENSE,
  TAUX_TVA,
  estCategorie,
  libelleCategorie,
  tvaDe,
  type DepenseDTO,
  type ModeDepense,
  type MoisResultat,
} from "@/lib/depenses-shared";
import { enregistrerDepense, supprimerDepense } from "@/app/admin/depenses/actions";

const nomMois = (m: string, long = false) =>
  new Intl.DateTimeFormat("fr-FR", { month: long ? "long" : "short", timeZone: "UTC" }).format(new Date(`${m}-15T12:00:00Z`));

export function DepensesView({ depenses, resultat, aVehicule, electrique }: { depenses: DepenseDTO[]; resultat: MoisResultat[]; aVehicule: boolean; electrique: boolean }) {
  const [edition, setEdition] = useState<DepenseDTO | "nouvelle" | null>(null);
  const [cat, setCat] = useState("");
  const [mois, setMois] = useState("");
  const [q, setQ] = useState("");

  const cur = resultat[resultat.length - 1];
  const prec = resultat[resultat.length - 2];
  const postes = Object.entries(cur.parCategorie).sort((a, b) => b[1] - a[1]);
  const moisDispo = useMemo(() => Array.from(new Set(depenses.map((d) => ymdInZone(new Date(d.date)).slice(0, 7)))), [depenses]);
  const categoriesUtilisees = Object.keys(CATEGORIES).filter((k) => resultat.some((m) => m.parCategorie[k]));

  const liste = depenses.filter((d) => {
    if (cat && d.categorie !== cat) return false;
    if (mois && ymdInZone(new Date(d.date)).slice(0, 7) !== mois) return false;
    if (!q.trim()) return true;
    return `${d.libelle} ${d.fournisseur ?? ""}`.toLowerCase().includes(q.trim().toLowerCase());
  });
  const sansJustif = depenses.filter((d) => !d.justificatif && d.modePaiement !== "prelevement").length;

  return (
    <>
      <PageHead
        title={
          <>
            Dépenses <i>&amp; résultat</i>
          </>
        }
      >
        <a className="b-btn ghost" href={`/admin/depenses/export${mois ? `?annee=${mois.slice(0, 4)}` : ""}`}>
          Exporter (CSV)
        </a>
        <button type="button" className="b-btn" onClick={() => setEdition("nouvelle")}>
          + Dépense
        </button>
      </PageHead>
      <div className="b-page">
        <div className="b-kpis">
          <div className="b-card b-kpi">
            <span>Chiffre d’affaires HT, {nomMois(cur.mois, true)}</span>
            <b>{eur(cur.caHt)}</b>
            <small>
              {cur.courses} course{cur.courses > 1 ? "s" : ""} terminée{cur.courses > 1 ? "s" : ""} · {eur(cur.caTtc)} TTC
            </small>
          </div>
          <div className="b-card b-kpi">
            <span>Dépenses HT</span>
            <b>{eur(cur.depensesHt)}</b>
            <small>
              {prec ? `${nomMois(prec.mois)} : ${eur(prec.depensesHt)}` : `${eur(cur.depensesTtc)} TTC`}
            </small>
          </div>
          <div className="b-card b-kpi">
            <span>Résultat avant cotisations</span>
            <b className={cur.resultat < 0 ? "b-down" : "b-up"}>{eur(cur.resultat)}</b>
            <small>{cur.caHt ? `marge ${Math.round((cur.resultat / cur.caHt) * 100)} %` : "pas encore de chiffre d’affaires"}</small>
          </div>
          <div className="b-card b-kpi">
            <span>Coût par km facturé</span>
            <b>{cur.km ? eur2(Math.round(cur.depensesHt / cur.km)) : "—"}</b>
            <small>{cur.km ? `${cur.km.toLocaleString("fr-FR")} km sur les courses du mois` : "km des courses non renseignés"}</small>
          </div>
        </div>

        <div className="b-grid main">
          <section className="b-card">
            <div className="b-card-h">
              <h3>Compte de résultat simplifié</h3>
              <small>HT</small>
            </div>
            <div className="b-card-b b-scroll-x">
              <table className="b-table b-resultat">
                <thead>
                  <tr>
                    <th />
                    {resultat.map((m) => (
                      <th key={m.mois} className="r">
                        {nomMois(m.mois, true)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Chiffre d’affaires</td>
                    {resultat.map((m) => (
                      <td key={m.mois} className="r num">
                        {eur(m.caHt)}
                      </td>
                    ))}
                  </tr>
                  {categoriesUtilisees.map((k) => (
                    <tr key={k} className="sub">
                      <td>{libelleCategorie(k)}</td>
                      {resultat.map((m) => (
                        <td key={m.mois} className="r num">
                          {m.parCategorie[k] ? `− ${eur(m.parCategorie[k])}` : "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="total">
                    <td>Résultat</td>
                    {resultat.map((m) => (
                      <td key={m.mois} className={`r num ${m.resultat < 0 ? "b-down" : ""}`}>
                        {eur(m.resultat)}
                      </td>
                    ))}
                  </tr>
                  <tr className="sub">
                    <td>TVA collectée − TVA déductible</td>
                    {resultat.map((m) => (
                      <td key={m.mois} className="r num">
                        {eur(m.tvaNette)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
              <p className="b-hint-sm">
                Estimation à partir des courses terminées (prix TTC, TVA 10 %) et des dépenses saisies, avant cotisations sociales et impôt. À valider avec
                votre expert-comptable.
              </p>
            </div>
          </section>

          <section className="b-card">
            <div className="b-card-h">
              <h3>Dépenses de {nomMois(cur.mois, true)}</h3>
              <small>par poste, HT</small>
            </div>
            <div className="b-card-b">
              {postes.length ? (
                postes.map(([k, v]) => (
                  <div key={k} className="b-bar-row">
                    <div>
                      <span>{libelleCategorie(k)}</span>
                      <span className="num">{eur(v)}</span>
                    </div>
                    <div className="b-meter">
                      <i style={{ width: `${(v / postes[0][1]) * 100}%`, background: "var(--b-brass)" }} />
                    </div>
                  </div>
                ))
              ) : (
                <div className="b-empty">Aucune dépense saisie ce mois-ci.</div>
              )}
              {sansJustif ? (
                <p className="b-hint-sm" style={{ marginTop: 14 }}>
                  {sansJustif} dépense{sansJustif > 1 ? "s" : ""} sans justificatif (hors prélèvements).
                </p>
              ) : null}
            </div>
          </section>
        </div>

        <div className="b-toolbar" style={{ marginTop: 24 }}>
          <h3 className="b-h3">Toutes les dépenses</h3>
          <select className="b-input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filtrer par poste">
            <option value="">Tous les postes</option>
            {Object.entries(CATEGORIES).map(([k, c]) => (
              <option key={k} value={k}>
                {c.label}
              </option>
            ))}
          </select>
          <select className="b-input" value={mois} onChange={(e) => setMois(e.target.value)} aria-label="Filtrer par mois">
            <option value="">Tous les mois</option>
            {moisDispo.map((m) => (
              <option key={m} value={m}>
                {nomMois(m, true)} {m.slice(0, 4)}
              </option>
            ))}
          </select>
          <input className="b-input" placeholder="Libellé, fournisseur…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
        </div>
        <div className="b-card">
          {liste.length ? (
            <div className="b-scroll-x">
              <table className="b-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Poste</th>
                    <th>Libellé</th>
                    <th className="r">TTC</th>
                    <th className="r">TVA</th>
                    <th>Paiement</th>
                    <th>Justificatif</th>
                  </tr>
                </thead>
                <tbody>
                  {liste.map((d) => (
                    <tr key={d.id} className="click" tabIndex={0} onClick={() => setEdition(d)} onKeyDown={(e) => e.key === "Enter" && setEdition(d)}>
                      <td>{jourCourt(d.date)}</td>
                      <td>
                        <span className="b-tag">{libelleCategorie(d.categorie)}</span>
                      </td>
                      <td>
                        {d.libelle}
                        {d.fournisseur || d.litres ? (
                          <small>
                            {[d.fournisseur, d.litres ? `${String(d.litres).replace(".", ",")} ${electrique ? "kWh" : "L"}` : null, d.kilometrage ? `${d.kilometrage.toLocaleString("fr-FR")} km` : null]
                              .filter(Boolean)
                              .join(" · ")}
                          </small>
                        ) : null}
                      </td>
                      <td className="r num">{eur2(d.montantCents)}</td>
                      <td className="r num b-muted">{d.tvaPourcent ? eur2(tvaDe(d.montantCents, d.tvaPourcent)) : "—"}</td>
                      <td className="b-muted">{MODES_DEPENSE[d.modePaiement as ModeDepense] ?? d.modePaiement}</td>
                      <td className="b-muted">{d.justificatif ? "✓ joint" : d.modePaiement === "prelevement" ? "relevé" : "à joindre"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="b-table-foot">
                {liste.length} dépense{liste.length > 1 ? "s" : ""} · {eur2(liste.reduce((s, d) => s + d.montantCents, 0))} TTC
              </div>
            </div>
          ) : (
            <div className="b-empty">{depenses.length ? "Aucune dépense pour ces filtres." : "Pas encore de dépense. Commencez par le prochain plein ou le loyer du véhicule."}</div>
          )}
        </div>
      </div>

      {edition ? <DepenseDrawer key={edition === "nouvelle" ? "n" : edition.id} d={edition === "nouvelle" ? null : edition} aVehicule={aVehicule} electrique={electrique} onClose={() => setEdition(null)} /> : null}
    </>
  );
}

function DepenseDrawer({ d, aVehicule, electrique, onClose }: { d: DepenseDTO | null; aVehicule: boolean; electrique: boolean; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [arme, setArme] = useState(false);
  const [f, setF] = useState({
    date: d ? ymdInZone(new Date(d.date)) : ymdInZone(new Date()),
    categorie: d?.categorie ?? "carburant",
    libelle: d?.libelle ?? "",
    fournisseur: d?.fournisseur ?? "",
    montant: d ? (d.montantCents / 100).toFixed(2) : "",
    tvaPourcent: String(d?.tvaPourcent ?? 20),
    modePaiement: d?.modePaiement ?? "carte",
    kilometrage: d?.kilometrage != null ? String(d.kilometrage) : "",
    litres: d?.litres != null ? String(d.litres) : "",
  });
  const [justif, setJustif] = useState<Fichier | null>(d?.justificatif ?? null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const montantCents = Math.round((Number(f.montant.replace(",", ".")) || 0) * 100);
  const tva = tvaDe(montantCents, Number(f.tvaPourcent));

  const enregistrer = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(undefined);
      const res = await enregistrerDepense(d?.id ?? null, {
        ...f,
        categorie: f.categorie as keyof typeof CATEGORIES,
        modePaiement: f.modePaiement as ModeDepense,
        montant: Number(f.montant.replace(",", ".")) || 0,
        tvaPourcent: Number(f.tvaPourcent),
        litres: f.litres.replace(",", "."),
        justificatifId: justif?.id ?? "",
      });
      if (!res.ok) return setError(res.error);
      onClose();
      router.refresh();
    });
  };

  const supprimer = () =>
    start(async () => {
      if (!d) return;
      const res = await supprimerDepense(d.id);
      if (!res.ok) return setError(res.error);
      onClose();
      router.refresh();
    });

  return (
    <>
      <div className="b-scrim" onClick={onClose} aria-hidden />
      <form className="b-drawer" role="dialog" aria-modal="true" aria-labelledby="dep-titre" onSubmit={enregistrer}>
        <div className="b-drawer-h">
          <h3 id="dep-titre">{d ? "Dépense" : "Nouvelle dépense"}</h3>
          <button type="button" className="b-x" aria-label="Fermer" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="b-drawer-b b-fg">
          <div className="b-fg c2">
            <div className="b-f">
              <label htmlFor="dep-date">Date</label>
              <input id="dep-date" type="date" value={f.date} onChange={set("date")} required />
            </div>
            <div className="b-f">
              <label htmlFor="dep-cat">Poste</label>
              <select
                id="dep-cat"
                value={f.categorie}
                onChange={(e) => {
                  const v = e.target.value;
                  // le taux par défaut suit le poste, tant qu'on ne l'a pas changé à la main
                  setF((s) => ({ ...s, categorie: v, tvaPourcent: estCategorie(v) && estCategorie(s.categorie) && Number(s.tvaPourcent) === CATEGORIES[s.categorie].tva ? String(CATEGORIES[v].tva) : s.tvaPourcent }));
                }}
              >
                {Object.entries(CATEGORIES).map(([k, c]) => (
                  <option key={k} value={k}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="b-f">
            <label htmlFor="dep-lib">Libellé</label>
            <input id="dep-lib" value={f.libelle} onChange={set("libelle")} placeholder={electrique ? "Ex. Recharge borne, loyer LLD de janvier" : "Ex. Plein gazole, loyer LLD de janvier"} required />
          </div>
          <div className="b-f">
            <label htmlFor="dep-four">Fournisseur (facultatif)</label>
            <input id="dep-four" value={f.fournisseur} onChange={set("fournisseur")} placeholder="Ex. TotalEnergies, Sanef, Free" />
          </div>
          <div className="b-fg c3">
            <div className="b-f">
              <label htmlFor="dep-mt">Montant TTC (€)</label>
              <input id="dep-mt" inputMode="decimal" value={f.montant} onChange={set("montant")} placeholder="0,00" required />
            </div>
            <div className="b-f">
              <label htmlFor="dep-tva">TVA</label>
              <select id="dep-tva" value={f.tvaPourcent} onChange={set("tvaPourcent")}>
                {TAUX_TVA.map((t) => (
                  <option key={t} value={t}>
                    {t ? `${String(t).replace(".", ",")} %` : "sans TVA"}
                  </option>
                ))}
              </select>
            </div>
            <div className="b-f">
              <label htmlFor="dep-mode">Payé par</label>
              <select id="dep-mode" value={f.modePaiement} onChange={set("modePaiement")}>
                {Object.entries(MODES_DEPENSE).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {montantCents > 0 ? (
            <p className="b-hint-sm" style={{ margin: "-4px 0 0" }}>
              soit {eur2(montantCents - tva)} HT et {eur2(tva)} de TVA
            </p>
          ) : null}
          {f.categorie === "carburant" ? (
            <div className="b-fg c2">
              <div className="b-f">
                <label htmlFor="dep-km">Compteur (km)</label>
                <input id="dep-km" inputMode="numeric" value={f.kilometrage} onChange={set("kilometrage")} placeholder="Ex. 61 240" />
              </div>
              <div className="b-f">
                <label htmlFor="dep-l">{electrique ? "kWh rechargés" : "Litres"}</label>
                <input id="dep-l" inputMode="decimal" value={f.litres} onChange={set("litres")} placeholder="Ex. 52,4" />
              </div>
              <span className="hint" style={{ gridColumn: "1 / -1", fontSize: 12.5, color: "var(--b-ink-3)", fontStyle: "italic" }}>
                {aVehicule ? `Le compteur met à jour le kilométrage du véhicule ; ${electrique ? "les kWh" : "les litres"} donnent la consommation.` : "Ajoutez le véhicule pour suivre le kilométrage."}
              </span>
            </div>
          ) : null}
          <JustificatifField id="dep-justif" value={justif} onChange={setJustif} />
          {error ? (
            <div className="b-error" role="alert">
              {error}
            </div>
          ) : null}
        </div>
        <div className="b-drawer-f">
          {d ? (
            arme ? (
              <button type="button" className="b-btn danger" disabled={pending} onClick={supprimer}>
                Confirmer la suppression
              </button>
            ) : (
              <button type="button" className="b-btn ghost" onClick={() => setArme(true)}>
                Supprimer
              </button>
            )
          ) : (
            <button type="button" className="b-btn ghost" onClick={onClose}>
              Annuler
            </button>
          )}
          <button type="submit" className="b-btn" disabled={pending}>
            {pending ? "…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </>
  );
}
