"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { estElectrique } from "@/lib/vehicule-electrique";
import { eur, jourCourt, jourLong } from "@/components/admin/bureau/format";
import { JustificatifField, type Fichier } from "@/components/admin/bureau/JustificatifField";
import { ymdInZone } from "@/lib/dates";
import { ALERTE_REVISION_KM, etatDocument, prochaineRevision, type DepenseDTO, type DocumentDTO, type VehiculeDTO } from "@/lib/depenses-shared";
import { creerDocumentsTypes, enregistrerDocument, enregistrerVehicule, releverKm, supprimerDocument } from "@/app/admin/vehicule/actions";

const km = (n: number) => `${n.toLocaleString("fr-FR")} km`;

function useEchap(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
}

export function VehiculeView({ vehicule, documents, entretiens }: { vehicule: VehiculeDTO | null; documents: DocumentDTO[]; entretiens: DepenseDTO[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editVehicule, setEditVehicule] = useState(false);
  const [doc, setDoc] = useState<DocumentDTO | "nouveau" | null>(null);
  const [releve, setReleve] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; texte: string }>();

  const rev = vehicule ? prochaineRevision(vehicule) : null;
  const relever = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicule) return;
    const n = Number(releve.replace(/\s/g, ""));
    start(async () => {
      const res = await releverKm(vehicule.id, n);
      setMsg(res.ok ? { ok: true, texte: "Kilométrage enregistré." } : { ok: false, texte: res.error });
      if (res.ok) {
        setReleve("");
        router.refresh();
      }
    });
  };

  return (
    <>
      <PageHead
        title={
          <>
            Véhicule <i>&amp; documents</i>
          </>
        }
      />
      <div className="b-page">
        <div className="b-vehicule">
          <section className="b-card">
            <div className="b-card-h">
              <h3>La voiture</h3>
              {vehicule ? <small className="num">{vehicule.immatriculation}</small> : null}
            </div>
            <div className="b-card-b">
              {vehicule ? (
                <>
                  <div className="b-row">
                    <span>Modèle</span>
                    <b>{vehicule.modele}</b>
                  </div>
                  <div className="b-row">
                    <span>Couleur, places</span>
                    <b>
                      {[vehicule.couleur, `${vehicule.places} places`].filter(Boolean).join(" · ")}
                    </b>
                  </div>
                  {vehicule.energie || vehicule.miseEnCirculation ? (
                    <div className="b-row">
                      <span>Énergie, mise en circulation</span>
                      <b>{[vehicule.energie, vehicule.miseEnCirculation ? new Date(vehicule.miseEnCirculation).getFullYear() : null].filter(Boolean).join(" · ")}</b>
                    </div>
                  ) : null}
                  <div className="b-row">
                    <span>Kilométrage</span>
                    <b className="num">
                      {vehicule.kmActuel != null ? km(vehicule.kmActuel) : "non relevé"}
                      {vehicule.dernierReleve ? <small className="b-muted"> · {jourCourt(vehicule.dernierReleve)}</small> : null}
                    </b>
                  </div>
                  <div className="b-row">
                    <span>Rythme, consommation</span>
                    <b>
                      {vehicule.rythmeKmJour ? `${km(Math.round(vehicule.rythmeKmJour * 30))} / mois` : "—"}
                      {vehicule.consommation ? ` · ${String(vehicule.consommation).replace(".", ",")} ${estElectrique(vehicule.energie) ? "kWh" : "L"}/100` : ""}
                    </b>
                  </div>

                  <form className="b-f" style={{ marginTop: 14 }} onSubmit={relever}>
                    <label htmlFor="v-releve">Relevé du compteur</label>
                    <div style={{ display: "flex", gap: 6 }}>
                      <input id="v-releve" inputMode="numeric" value={releve} onChange={(e) => setReleve(e.target.value)} placeholder={vehicule.kmActuel != null ? String(vehicule.kmActuel) : "Ex. 61240"} style={{ flex: 1 }} />
                      <button type="submit" className="b-btn sm" disabled={pending || !releve.trim()}>
                        Enregistrer
                      </button>
                    </div>
                    {msg ? (
                      <span className={msg.ok ? "hint" : "b-error"} role={msg.ok ? "status" : "alert"}>
                        {msg.texte}
                      </span>
                    ) : (
                      <span className="hint">Les pleins avec le compteur comptent aussi comme relevés.</span>
                    )}
                  </form>

                  <div className="b-sect">Prochaine révision</div>
                  {rev && vehicule.kmProchaineRevision != null && vehicule.kmActuel != null ? (
                    <>
                      <div className="b-bar-row" style={{ margin: 0 }}>
                        <div>
                          <span className="num">{km(vehicule.kmActuel)}</span>
                          <span className="num">{km(vehicule.kmProchaineRevision)}</span>
                        </div>
                        <div className="b-meter">
                          <i
                            style={{
                              width: `${Math.max(2, Math.min(100, (1 - rev.reste / 30000) * 100))}%`,
                              background: rev.reste <= 0 ? "var(--b-red)" : rev.reste <= ALERTE_REVISION_KM ? "var(--b-brass)" : "var(--b-green)",
                            }}
                          />
                        </div>
                      </div>
                      <p style={{ fontSize: 14, margin: "8px 0 0" }} className={rev.reste <= 0 ? "b-down" : ""}>
                        {rev.reste <= 0 ? `Dépassée de ${km(-rev.reste)}` : `Dans ${km(rev.reste)}`}
                        {rev.date && rev.reste > 0 ? `, vers le ${jourLong(rev.date).replace(/^\S+ /, "")} au rythme actuel` : ""}
                      </p>
                    </>
                  ) : (
                    <p className="b-hint-sm">Renseignez le kilométrage de la prochaine révision dans la fiche du véhicule.</p>
                  )}

                  <div className="b-sect">Entretien &amp; lavages récents</div>
                  {entretiens.length ? (
                    entretiens.map((d) => (
                      <div key={d.id} className="b-row" style={{ fontSize: 14 }}>
                        <span>{jourCourt(d.date)}</span>
                        <b>
                          {d.libelle} · <span className="num">{eur(d.montantCents)}</span>
                        </b>
                      </div>
                    ))
                  ) : (
                    <p className="b-hint-sm">
                      Aucun entretien saisi. Les dépenses « Entretien » et « Lavage » apparaissent ici (<Link href="/admin/depenses">Dépenses</Link>).
                    </p>
                  )}
                  <div className="b-actions" style={{ marginTop: 16 }}>
                    <button type="button" className="b-btn line sm" onClick={() => setEditVehicule(true)}>
                      Modifier la fiche
                    </button>
                  </div>
                </>
              ) : (
                <div className="b-empty">
                  <p style={{ margin: "0 0 12px" }}>Ajoutez la voiture pour suivre son kilométrage, ses révisions et sa consommation.</p>
                  <button type="button" className="b-btn" onClick={() => setEditVehicule(true)}>
                    Ajouter le véhicule
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="b-card">
            <div className="b-card-h">
              <h3>Documents &amp; échéances</h3>
              <button type="button" className="b-btn ghost sm" onClick={() => setDoc("nouveau")}>
                + Document
              </button>
            </div>
            <div className="b-card-b" style={{ paddingTop: 0 }}>
              {documents.length ? (
                documents.map((d) => {
                  const e = etatDocument(d.echeance);
                  return (
                    <div key={d.id} className="b-doc-row">
                      <div>
                        <b>{d.nom}</b>
                        <small>{[d.reference, d.justificatif ? "copie jointe" : null].filter(Boolean).join(" · ") || "\u00a0"}</small>
                      </div>
                      <div>
                        {d.echeance ? jourCourt(d.echeance) + " " + new Date(d.echeance).getFullYear() : "—"}
                        <small>{e.jours == null ? "à renseigner" : e.jours < 0 ? `il y a ${-e.jours} j` : `dans ${e.jours} j`}</small>
                      </div>
                      <div>
                        <span className={`b-chip ${e.chip}`}>{e.label}</span>
                      </div>
                      <div>
                        <button type="button" className="b-btn ghost sm" onClick={() => setDoc(d)}>
                          Modifier
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="b-empty">
                  <p style={{ margin: "0 0 12px" }}>Carte VTC, assurance, contrôle technique… notez leurs échéances pour être prévenu à temps.</p>
                  <button
                    type="button"
                    className="b-btn line"
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        await creerDocumentsTypes();
                        router.refresh();
                      })
                    }
                  >
                    Ajouter les documents habituels d’un VTC
                  </button>
                </div>
              )}
              <p className="b-hint-sm" style={{ marginTop: 12 }}>
                Le tableau de bord signale chaque document qui expire dans moins de 60 jours.
              </p>
            </div>
          </section>
        </div>
      </div>

      {editVehicule ? <VehiculeDrawer v={vehicule} onClose={() => setEditVehicule(false)} /> : null}
      {doc ? <DocumentDrawer key={doc === "nouveau" ? "n" : doc.id} d={doc === "nouveau" ? null : doc} onClose={() => setDoc(null)} /> : null}
    </>
  );
}

function VehiculeDrawer({ v, onClose }: { v: VehiculeDTO | null; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [f, setF] = useState({
    modele: v?.modele ?? "",
    immatriculation: v?.immatriculation ?? "",
    couleur: v?.couleur ?? "",
    places: String(v?.places ?? 4),
    energie: v?.energie ?? "",
    miseEnCirculation: v?.miseEnCirculation ? ymdInZone(new Date(v.miseEnCirculation)) : "",
    kmProchaineRevision: v?.kmProchaineRevision != null ? String(v.kmProchaineRevision) : "",
    kmActuel: "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  useEchap(onClose);

  const enregistrer = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(undefined);
      const res = await enregistrerVehicule(v?.id ?? null, {
        ...f,
        places: Number(f.places),
        kmProchaineRevision: f.kmProchaineRevision.replace(/\s/g, ""),
        kmActuel: f.kmActuel.replace(/\s/g, ""),
      });
      if (!res.ok) return setError(res.error);
      onClose();
      router.refresh();
    });
  };

  return (
    <>
      <div className="b-scrim" onClick={onClose} aria-hidden />
      <form className="b-drawer" role="dialog" aria-modal="true" aria-labelledby="veh-titre" onSubmit={enregistrer}>
        <div className="b-drawer-h">
          <h3 id="veh-titre">{v ? "Le véhicule" : "Ajouter le véhicule"}</h3>
          <button type="button" className="b-x" aria-label="Fermer" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="b-drawer-b b-fg">
          <div className="b-f">
            <label htmlFor="veh-modele">Modèle</label>
            <input id="veh-modele" value={f.modele} onChange={set("modele")} placeholder="Ex. Mercedes EQV 300" required />
          </div>
          <div className="b-fg c2">
            <div className="b-f">
              <label htmlFor="veh-immat">Immatriculation</label>
              <input id="veh-immat" value={f.immatriculation} onChange={set("immatriculation")} placeholder="AB-123-CD" required />
            </div>
            <div className="b-f">
              <label htmlFor="veh-couleur">Couleur</label>
              <input id="veh-couleur" value={f.couleur} onChange={set("couleur")} />
            </div>
          </div>
          <div className="b-fg c3">
            <div className="b-f">
              <label htmlFor="veh-places">Places passagers</label>
              <select id="veh-places" value={f.places} onChange={set("places")}>
                {[3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </div>
            <div className="b-f">
              <label htmlFor="veh-energie">Énergie</label>
              <select id="veh-energie" value={f.energie} onChange={set("energie")}>
                <option value="">—</option>
                {["Hybride", "Hybride rechargeable", "Électrique", "Diesel", "Essence"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
            <div className="b-f">
              <label htmlFor="veh-mec">Mise en circulation</label>
              <input id="veh-mec" type="date" value={f.miseEnCirculation} onChange={set("miseEnCirculation")} />
            </div>
          </div>
          <div className="b-fg c2">
            {!v ? (
              <div className="b-f">
                <label htmlFor="veh-km">Kilométrage actuel</label>
                <input id="veh-km" inputMode="numeric" value={f.kmActuel} onChange={set("kmActuel")} />
              </div>
            ) : null}
            <div className="b-f">
              <label htmlFor="veh-rev">Prochaine révision à (km)</label>
              <input id="veh-rev" inputMode="numeric" value={f.kmProchaineRevision} onChange={set("kmProchaineRevision")} placeholder="Ex. 75000" />
            </div>
          </div>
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
          <button type="submit" className="b-btn" disabled={pending}>
            {pending ? "…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </>
  );
}

function DocumentDrawer({ d, onClose }: { d: DocumentDTO | null; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [arme, setArme] = useState(false);
  const [f, setF] = useState({
    nom: d?.nom ?? "",
    reference: d?.reference ?? "",
    echeance: d?.echeance ? ymdInZone(new Date(d.echeance)) : "",
    notes: d?.notes ?? "",
  });
  const [justif, setJustif] = useState<Fichier | null>(d?.justificatif ?? null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  useEchap(onClose);

  const enregistrer = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(undefined);
      const res = await enregistrerDocument(d?.id ?? null, { ...f, justificatifId: justif?.id ?? "" });
      if (!res.ok) return setError(res.error);
      onClose();
      router.refresh();
    });
  };
  const supprimer = () =>
    start(async () => {
      if (!d) return;
      const res = await supprimerDocument(d.id);
      if (!res.ok) return setError(res.error);
      onClose();
      router.refresh();
    });

  return (
    <>
      <div className="b-scrim" onClick={onClose} aria-hidden />
      <form className="b-drawer" role="dialog" aria-modal="true" aria-labelledby="doc-titre" onSubmit={enregistrer}>
        <div className="b-drawer-h">
          <h3 id="doc-titre">{d ? "Document" : "Nouveau document"}</h3>
          <button type="button" className="b-x" aria-label="Fermer" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="b-drawer-b b-fg">
          <div className="b-f">
            <label htmlFor="doc-nom">Nom</label>
            <input id="doc-nom" value={f.nom} onChange={set("nom")} placeholder="Ex. Contrôle technique" required />
          </div>
          <div className="b-fg c2">
            <div className="b-f">
              <label htmlFor="doc-ref">Référence</label>
              <input id="doc-ref" value={f.reference} onChange={set("reference")} placeholder="N° de carte, de contrat…" />
            </div>
            <div className="b-f">
              <label htmlFor="doc-ech">Échéance</label>
              <input id="doc-ech" type="date" value={f.echeance} onChange={set("echeance")} />
            </div>
          </div>
          <div className="b-f">
            <label htmlFor="doc-notes">Notes</label>
            <textarea id="doc-notes" value={f.notes} onChange={set("notes")} />
          </div>
          <JustificatifField id="doc-fichier" label="Copie du document" value={justif} onChange={setJustif} />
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
