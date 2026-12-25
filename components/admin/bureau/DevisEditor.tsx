"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { DevisChip } from "@/components/admin/bureau/DevisListView";
import { eur, eur2, jourCourt, jourLong, versChampDate } from "@/components/admin/bureau/format";
import { zones } from "@/config/tarifs";
import { useTarifs } from "@/components/providers/TarifsProvider";
import { TYPES, nomClient, type ClientMini } from "@/lib/admin-courses-shared";
import { convertible, htDe, statutAffiche, totalLignes, type DevisDTO, type LigneDevis } from "@/lib/devis-shared";
import { estimerDevis, type TypeCourse } from "@/lib/quote";
import {
  convertirEnCourse,
  dupliquerDevis,
  enregistrerDevis,
  envoyerDevis,
  marquerReponse,
  rouvrirDevis,
  supprimerDevis,
  type DevisInput,
} from "@/app/admin/devis/actions";

/** Clé de sessionStorage par laquelle la page Carte & tarif transmet un trajet chiffré. */
export const CLE_PRESET_DEVIS = "marty-devis-preset";

export type DevisPreset = Partial<{
  clientId: string;
  objet: string;
  dateHeure: string;
  typeCourse: TypeCourse;
  zoneDepart: string;
  zoneArrivee: string;
  depart: string;
  arrivee: string;
  kilometres: number;
  dureeMinutes: number;
  nombrePassagers: number;
  heuresDisposition: number;
  siegeEnfant: boolean;
  lignes: LigneDevis[];
}>;

type Ligne = { libelle: string; quantite: string; prixEuros: string };

type Etat = {
  clientId: string;
  nouveau: boolean;
  ncName: string;
  ncTel: string;
  ncEmail: string;
  ncSociete: string;
  objet: string;
  dateHeure: string;
  typeCourse: TypeCourse;
  zoneDepart: string;
  zoneArrivee: string;
  depart: string;
  arrivee: string;
  kilometres: string;
  dureeMinutes: string;
  nombrePassagers: string;
  heuresDisposition: string;
  siegeEnfant: boolean;
  lignes: Ligne[];
  validiteJours: string;
  message: string;
};

const s = (n: number | null | undefined) => (n == null ? "" : String(n));
const versLigne = (l: LigneDevis): Ligne => ({ libelle: l.libelle, quantite: String(l.quantite), prixEuros: String(l.prixUnitaireCents / 100) });

function etatInitial(devis: DevisDTO | null, clients: ClientMini[], p: DevisPreset = {}): Etat {
  return {
    clientId: devis?.client.id ?? (p.clientId && clients.some((c) => c.id === p.clientId) ? p.clientId : ""),
    nouveau: !devis && clients.length === 0,
    ncName: "",
    ncTel: "",
    ncEmail: "",
    ncSociete: "",
    objet: devis?.objet ?? p.objet ?? "",
    dateHeure: devis?.dateHeure ? versChampDate(devis.dateHeure) : p.dateHeure ?? "",
    typeCourse: (devis?.typeCourse as TypeCourse) ?? p.typeCourse ?? "ville",
    zoneDepart: devis?.zoneDepart ?? p.zoneDepart ?? "",
    zoneArrivee: devis?.zoneArrivee ?? p.zoneArrivee ?? "",
    depart: devis?.depart ?? p.depart ?? "",
    arrivee: devis?.arrivee ?? p.arrivee ?? "",
    kilometres: devis ? s(devis.kilometres) : s(p.kilometres),
    dureeMinutes: devis ? s(devis.dureeMinutes) : s(p.dureeMinutes),
    nombrePassagers: s(devis?.nombrePassagers ?? p.nombrePassagers ?? 1),
    heuresDisposition: s(devis?.heuresDisposition ?? p.heuresDisposition ?? 3),
    siegeEnfant: devis?.siegeEnfant ?? p.siegeEnfant ?? false,
    lignes: (devis?.lignes ?? p.lignes ?? [{ libelle: "", quantite: 1, prixUnitaireCents: 0 }]).map(versLigne),
    validiteJours: s(devis?.validiteJours ?? 15),
    message: devis?.message ?? "",
  };
}

function lignesCents(lignes: Ligne[]): LigneDevis[] {
  return lignes.map((l) => ({
    libelle: l.libelle.trim(),
    quantite: Number(l.quantite.replace(",", ".")) || 0,
    prixUnitaireCents: Math.round((Number(l.prixEuros.replace(",", ".")) || 0) * 100),
  }));
}

function whatsapp(tel: string | null, texte: string) {
  if (!tel) return null;
  let n = tel.replace(/\D/g, "");
  if (n.startsWith("0")) n = `33${n.slice(1)}`;
  if (n.length < 10) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(texte)}`;
}

export function DevisEditor({ devis, clients }: { devis: DevisDTO | null; clients: ClientMini[] }) {
  const tarifs = useTarifs();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();
  const [armed, setArmed] = useState<"supprimer" | null>(null);
  const [f, setF] = useState<Etat>(() => etatInitial(devis, clients));
  const [sale, setSale] = useState(false);

  // trajet chiffré sur la carte (nouveau devis uniquement)
  useEffect(() => {
    if (devis) return;
    const brut = sessionStorage.getItem(CLE_PRESET_DEVIS);
    if (!brut) return;
    sessionStorage.removeItem(CLE_PRESET_DEVIS);
    try {
      setF(etatInitial(null, clients, JSON.parse(brut) as DevisPreset));
      setSale(true);
    } catch {
      /* preset illisible : on part d'un devis vide */
    }
  }, [devis, clients]);

  // un devis rechargé après une action remplace le formulaire, sauf modifications en cours
  useEffect(() => {
    if (devis && !sale) setF(etatInitial(devis, clients));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devis]);

  const set = <K extends keyof Etat>(k: K, v: Etat[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    setSale(true);
  };
  const bind = (k: keyof Etat) => ({
    value: f[k] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(k, e.target.value as never),
  });
  const setLigne = (i: number, k: keyof Ligne, v: string) => set("lignes", f.lignes.map((l, j) => (j === i ? { ...l, [k]: v } : l)));

  const statut = devis ? statutAffiche(devis) : "BROUILLON";
  const verrouille = devis?.statut === "ACCEPTE" || devis?.statut === "REFUSE";
  const lignes = lignesCents(f.lignes);
  const total = totalLignes(lignes);
  const client = clients.find((c) => c.id === f.clientId) ?? devis?.client ?? null;
  const lien = devis && typeof window !== "undefined" ? `${window.location.origin}/devis/${devis.jeton}` : "";

  const grille =
    f.typeCourse === "disposition" || (f.zoneDepart && f.zoneArrivee)
      ? estimerDevis({
          typeCourse: f.typeCourse,
          zoneDepart: (f.zoneDepart || "paris") as (typeof zones)[number]["id"],
          zoneArrivee: (f.zoneArrivee || "paris") as (typeof zones)[number]["id"],
          dateHeure: f.dateHeure || null,
          heuresDisposition: Number(f.heuresDisposition) || 3,
          siegeEnfant: f.siegeEnfant,
        }, tarifs)
      : null;

  const input = (): DevisInput => ({
    clientId: f.nouveau ? undefined : f.clientId || undefined,
    nouveauClient: f.nouveau ? { name: f.ncName, telephone: f.ncTel, email: f.ncEmail, societe: f.ncSociete } : undefined,
    objet: f.objet,
    dateHeure: f.dateHeure || null,
    typeCourse: f.typeCourse,
    zoneDepart: f.zoneDepart || null,
    zoneArrivee: f.zoneArrivee || null,
    depart: f.depart,
    arrivee: f.arrivee,
    kilometres: f.kilometres === "" ? null : Number(f.kilometres),
    dureeMinutes: f.dureeMinutes === "" ? null : Number(f.dureeMinutes),
    nombrePassagers: Number(f.nombrePassagers) || 1,
    heuresDisposition: f.heuresDisposition === "" ? null : Number(f.heuresDisposition),
    siegeEnfant: f.siegeEnfant,
    lignes,
    validiteJours: Number(f.validiteJours) || 15,
    message: f.message,
  });

  /** Enregistre si besoin, puis enchaîne l'action donnée sur l'id du devis. */
  const lancer = (apres?: (id: string) => Promise<{ ok: boolean; error?: string; id?: string }>, succes?: string) =>
    start(async () => {
      setError(undefined);
      setInfo(undefined);
      let id = devis?.id;
      if (!verrouille && (sale || !id)) {
        const res = await enregistrerDevis(id ?? null, input());
        if (!res.ok) return setError(res.error);
        id = res.id!;
        setSale(false);
      }
      if (apres && id) {
        const res = await apres(id);
        if (!res.ok) {
          setError(res.error);
          if (!devis) router.replace(`/admin/devis/${id}`);
          return;
        }
      }
      if (succes) setInfo(succes);
      if (!devis || devis.id !== id) router.replace(`/admin/devis/${id}`);
      router.refresh();
    });

  const copierLien = async () => {
    try {
      await navigator.clipboard.writeText(lien);
      setInfo("Lien copié. Collez-le dans un SMS ou un e-mail.");
    } catch {
      setInfo(lien);
    }
  };

  const texteWhatsapp = devis
    ? `Bonjour${client?.name ? ` ${client.name.split(" ")[0]}` : ""}, voici votre devis ${devis.reference} (${eur(total)} TTC) : ${lien}`
    : "";
  const lienWa = devis ? whatsapp(client?.telephone ?? null, texteWhatsapp) : null;

  return (
    <>
      <PageHead
        title={
          devis ? (
            <>
              Devis <span className="num">{devis.reference}</span>
            </>
          ) : (
            "Nouveau devis"
          )
        }
      >
        <Link className="b-btn ghost" href="/admin/devis">
          ‹ Tous les devis
        </Link>
      </PageHead>
      <div className="b-page b-devis">
        <form
          className="b-card"
          onSubmit={(e) => {
            e.preventDefault();
            lancer(undefined, "Devis enregistré.");
          }}
        >
          <fieldset disabled={verrouille || pending} className="b-card-b b-fg" style={{ border: 0, margin: 0, minWidth: 0 }}>
            {verrouille ? (
              <p className="b-note">
                Ce devis a reçu une réponse : il ne se modifie plus. Dupliquez-le pour en faire une nouvelle version, ou rouvrez-le.
              </p>
            ) : null}

            <div className="b-sect">Client</div>
            {f.nouveau ? (
              <div className="b-box b-fg">
                <div className="b-fg c2">
                  <div className="b-f">
                    <label htmlFor="dv-ncname">Nom</label>
                    <input id="dv-ncname" {...bind("ncName")} required autoFocus />
                  </div>
                  <div className="b-f">
                    <label htmlFor="dv-ncsoc">Société (facultatif)</label>
                    <input id="dv-ncsoc" {...bind("ncSociete")} />
                  </div>
                </div>
                <div className="b-fg c2">
                  <div className="b-f">
                    <label htmlFor="dv-nctel">Téléphone</label>
                    <input id="dv-nctel" type="tel" {...bind("ncTel")} />
                  </div>
                  <div className="b-f">
                    <label htmlFor="dv-ncemail">E-mail (pour l’envoi)</label>
                    <input id="dv-ncemail" type="email" {...bind("ncEmail")} />
                  </div>
                </div>
                {clients.length ? (
                  <button type="button" className="b-btn ghost sm" onClick={() => set("nouveau", false)}>
                    Choisir un client existant
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="b-f">
                <label htmlFor="dv-client">Client</label>
                <select
                  id="dv-client"
                  value={f.clientId}
                  required
                  onChange={(e) => (e.target.value === "__new" ? set("nouveau", true) : set("clientId", e.target.value))}
                >
                  <option value="">Choisir…</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {nomClient(c)}
                      {c.societe ? ` · ${c.societe}` : ""}
                      {c.email ? ` · ${c.email}` : c.telephone ? ` · ${c.telephone}` : ""}
                    </option>
                  ))}
                  <option value="__new">+ Nouveau client…</option>
                </select>
                {client && !client.email ? <span className="hint">Pas d’e-mail : le devis partira par lien (SMS, WhatsApp).</span> : null}
              </div>
            )}

            <div className="b-f">
              <label htmlFor="dv-objet">Objet</label>
              <input id="dv-objet" placeholder="Ex. Transfert Paris → Roissy, séminaire du 12 mars" {...bind("objet")} />
            </div>

            <div className="b-sect">Le trajet</div>
            <div className="b-fg c3">
              <div className="b-f">
                <label htmlFor="dv-date">Date et heure</label>
                <input id="dv-date" type="datetime-local" {...bind("dateHeure")} />
              </div>
              <div className="b-f">
                <label htmlFor="dv-type">Type</label>
                <select id="dv-type" {...bind("typeCourse")}>
                  {Object.entries(TYPES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div className="b-f">
                <label htmlFor="dv-pax">Passagers</label>
                <input id="dv-pax" type="number" min={1} max={60} {...bind("nombrePassagers")} />
              </div>
            </div>
            <div className="b-fg c2">
              <div className="b-f">
                <label htmlFor="dv-dep">Départ</label>
                <input id="dv-dep" {...bind("depart")} />
              </div>
              <div className="b-f">
                <label htmlFor="dv-arr">{f.typeCourse === "disposition" ? "Destination (facultatif)" : "Arrivée"}</label>
                <input id="dv-arr" {...bind("arrivee")} />
              </div>
            </div>
            <div className="b-fg c3">
              <div className="b-f">
                <label htmlFor="dv-zd">Zone de départ</label>
                <select id="dv-zd" {...bind("zoneDepart")}>
                  <option value="">Hors grille</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="b-f">
                <label htmlFor="dv-za">Zone d’arrivée</label>
                <select id="dv-za" {...bind("zoneArrivee")}>
                  <option value="">Hors grille</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </div>
              {f.typeCourse === "disposition" ? (
                <div className="b-f">
                  <label htmlFor="dv-h">Heures</label>
                  <input id="dv-h" type="number" min={tarifs.dispositionMinimumHeures} max={16} {...bind("heuresDisposition")} />
                </div>
              ) : (
                <div className="b-fg c2" style={{ gap: 10 }}>
                  <div className="b-f">
                    <label htmlFor="dv-km">Km</label>
                    <input id="dv-km" type="number" min={0} {...bind("kilometres")} />
                  </div>
                  <div className="b-f">
                    <label htmlFor="dv-min">Min</label>
                    <input id="dv-min" type="number" min={0} {...bind("dureeMinutes")} />
                  </div>
                </div>
              )}
            </div>
            <label className="b-check">
              <input type="checkbox" checked={f.siegeEnfant} onChange={(e) => set("siegeEnfant", e.target.checked)} /> Siège enfant
            </label>

            <div className="b-sect">Les lignes</div>
            <div className="b-scroll-x">
              <table className="b-table b-lignes">
                <thead>
                  <tr>
                    <th>Désignation</th>
                    <th className="r" style={{ width: 80 }}>
                      Qté
                    </th>
                    <th className="r" style={{ width: 120 }}>
                      Prix TTC (€)
                    </th>
                    <th className="r" style={{ width: 100 }}>
                      Total
                    </th>
                    <th style={{ width: 36 }} aria-label="Supprimer" />
                  </tr>
                </thead>
                <tbody>
                  {f.lignes.map((l, i) => (
                    <tr key={i}>
                      <td>
                        <input aria-label={`Désignation, ligne ${i + 1}`} value={l.libelle} onChange={(e) => setLigne(i, "libelle", e.target.value)} />
                      </td>
                      <td>
                        <input
                          aria-label={`Quantité, ligne ${i + 1}`}
                          inputMode="decimal"
                          className="r"
                          value={l.quantite}
                          onChange={(e) => setLigne(i, "quantite", e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`Prix unitaire, ligne ${i + 1}`}
                          inputMode="decimal"
                          className="r"
                          value={l.prixEuros}
                          onChange={(e) => setLigne(i, "prixEuros", e.target.value)}
                        />
                      </td>
                      <td className="r num">{eur2(Math.round(lignes[i].quantite * lignes[i].prixUnitaireCents))}</td>
                      <td>
                        <button
                          type="button"
                          className="b-btn ghost sm"
                          aria-label={`Supprimer la ligne ${i + 1}`}
                          disabled={f.lignes.length === 1}
                          onClick={() => set("lignes", f.lignes.filter((_, j) => j !== i))}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="b-btn ghost sm" onClick={() => set("lignes", [...f.lignes, { libelle: "", quantite: "1", prixEuros: "" }])}>
                + Ajouter une ligne
              </button>
              {grille ? (
                <button
                  type="button"
                  className="b-btn ghost sm"
                  onClick={() =>
                    set("lignes", [
                      ...f.lignes.filter((l) => l.libelle.trim() || l.prixEuros),
                      { libelle: grille.label + (grille.estNuit ? " (tarif de nuit)" : ""), quantite: "1", prixEuros: String(grille.totalCents / 100) },
                    ])
                  }
                >
                  + Ligne au tarif de la grille ({eur(grille.totalCents)})
                </button>
              ) : null}
              <button
                type="button"
                className="b-btn ghost sm"
                onClick={() => set("lignes", [...f.lignes, { libelle: "Attente sur place (par heure)", quantite: "1", prixEuros: String(tarifs.attenteHeureCents / 100) }])}
              >
                + Attente
              </button>
            </div>

            <div className="b-sect">Envoi</div>
            <div className="b-fg c3">
              <div className="b-f">
                <label htmlFor="dv-val">Validité (jours)</label>
                <input id="dv-val" type="number" min={1} max={180} {...bind("validiteJours")} />
              </div>
            </div>
            <div className="b-f">
              <label htmlFor="dv-msg">Message au client (facultatif)</label>
              <textarea id="dv-msg" rows={3} placeholder="Affiché dans l’e-mail et en tête du devis." {...bind("message")} />
            </div>
          </fieldset>
          {!verrouille ? (
            <div className="b-drawer-f" style={{ position: "static" }}>
              <button type="submit" className="b-btn" disabled={pending}>
                {pending ? "…" : devis ? "Enregistrer" : "Enregistrer le brouillon"}
              </button>
              {sale && devis ? <span style={{ fontSize: 13.5, color: "var(--b-ink-3)" }}>Modifications non enregistrées</span> : null}
            </div>
          ) : null}
        </form>

        <aside className="b-devis-side">
          <section className="b-card">
            <div className="b-card-h">
              <h3>Le montant</h3>
              {devis ? <DevisChip devis={devis} /> : <span className="b-chip TERMINEE">Nouveau</span>}
            </div>
            <div className="b-card-b">
              <div className="b-big-price num">{eur(total)}</div>
              <div style={{ fontSize: 13.5, color: "var(--b-ink-3)", marginTop: 6 }}>
                {eur2(htDe(total))} HT · TVA {tarifs.tvaPourcent} % {eur2(total - htDe(total))}
              </div>
              {devis ? (
                <dl className="b-timeline">
                  <dt>Créé</dt>
                  <dd>{jourCourt(devis.createdAt)}</dd>
                  {devis.envoyeLe ? (
                    <>
                      <dt>Envoyé</dt>
                      <dd>{jourCourt(devis.envoyeLe)}</dd>
                    </>
                  ) : null}
                  {devis.statut === "ENVOYE" || devis.statut === "BROUILLON" ? (
                    <>
                      <dt>{statut === "EXPIRE" ? "Expiré" : "Valable"}</dt>
                      <dd className={statut === "EXPIRE" ? "b-down" : ""}>
                        {statut === "EXPIRE" ? "le " : "jusqu’au "}
                        {jourLong(devis.expireLe)}
                      </dd>
                    </>
                  ) : null}
                  {devis.reponduLe ? (
                    <>
                      <dt>{devis.statut === "ACCEPTE" ? "Accepté" : "Refusé"}</dt>
                      <dd>{jourCourt(devis.reponduLe)}</dd>
                    </>
                  ) : null}
                  {devis.reservation ? (
                    <>
                      <dt>Course</dt>
                      <dd>
                        <Link href={`/admin/courses?ouvrir=${devis.reservation.id}`}>bon n° {devis.reservation.numero}</Link>
                      </dd>
                    </>
                  ) : null}
                </dl>
              ) : null}
            </div>
          </section>

          {error ? (
            <div className="b-error" role="alert">
              {error}
            </div>
          ) : null}
          {info ? (
            <div className="b-note" role="status" style={{ wordBreak: "break-all" }}>
              {info}
            </div>
          ) : null}

          {devis ? (
            <section className="b-card">
              <div className="b-card-h">
                <h3>Actions</h3>
              </div>
              <div className="b-card-b b-actions">
                {devis.statut === "BROUILLON" || devis.statut === "ENVOYE" ? (
                  <>
                    <button
                      type="button"
                      className="b-btn"
                      disabled={pending || !client?.email}
                      title={client?.email ? undefined : "Ce client n’a pas d’e-mail"}
                      onClick={() => lancer((id) => envoyerDevis(id, true), `Devis envoyé à ${client?.email}.`)}
                    >
                      {devis.statut === "ENVOYE" ? "Renvoyer par e-mail" : "Envoyer par e-mail"}
                    </button>
                    <div className="b-actions-row">
                      <button type="button" className="b-btn line sm" onClick={copierLien}>
                        Copier le lien
                      </button>
                      {lienWa ? (
                        <a className="b-btn line sm" href={lienWa} target="_blank" rel="noreferrer">
                          WhatsApp
                        </a>
                      ) : null}
                      <a className="b-btn line sm" href={`/devis/${devis.jeton}`} target="_blank" rel="noreferrer">
                        Aperçu
                      </a>
                    </div>
                    {devis.statut === "BROUILLON" ? (
                      <button
                        type="button"
                        className="b-btn ghost sm"
                        disabled={pending}
                        onClick={() => lancer((id) => envoyerDevis(id, false), "Marqué comme envoyé : la validité court à partir d’aujourd’hui.")}
                      >
                        Marquer envoyé (lien transmis à la main)
                      </button>
                    ) : null}
                    {devis.statut === "ENVOYE" ? (
                      <>
                        <p className="b-hint-sm">Réponse reçue par téléphone ?</p>
                        <div className="b-actions-row">
                          <button type="button" className="b-btn sm" disabled={pending} onClick={() => lancer((id) => marquerReponse(id, true), "Devis accepté.")}>
                            Accepté
                          </button>
                          <button type="button" className="b-btn danger sm" disabled={pending} onClick={() => lancer((id) => marquerReponse(id, false), "Devis refusé.")}>
                            Refusé
                          </button>
                        </div>
                      </>
                    ) : null}
                  </>
                ) : null}

                {devis.statut === "ACCEPTE" ? (
                  devis.reservation ? (
                    <Link className="b-btn" href={`/admin/courses?ouvrir=${devis.reservation.id}`}>
                      Voir la course n° {devis.reservation.numero}
                    </Link>
                  ) : convertible(devis) ? (
                    <button
                      type="button"
                      className="b-btn"
                      disabled={pending}
                      onClick={() =>
                        start(async () => {
                          setError(undefined);
                          const res = await convertirEnCourse(devis.id);
                          if (!res.ok) return setError(res.error);
                          router.push(`/admin/courses?ouvrir=${res.id}`);
                        })
                      }
                    >
                      Convertir en course
                    </button>
                  ) : (
                    <p className="b-hint-sm">
                      Pour créer la course, il faut une date, un départ et une arrivée : rouvrez le devis pour les compléter.
                    </p>
                  )
                ) : null}

                {devis.statut === "ACCEPTE" || devis.statut === "REFUSE" || statut === "EXPIRE" ? (
                  <div className="b-actions-row">
                    <button
                      type="button"
                      className="b-btn line sm"
                      disabled={pending}
                      onClick={() =>
                        start(async () => {
                          const res = await dupliquerDevis(devis.id);
                          if (!res.ok) return setError(res.error);
                          router.push(`/admin/devis/${res.id}`);
                        })
                      }
                    >
                      Dupliquer
                    </button>
                    {!devis.reservation && devis.statut !== "ENVOYE" ? (
                      <button type="button" className="b-btn ghost sm" disabled={pending} onClick={() => lancer((id) => rouvrirDevis(id), "Devis rouvert en brouillon.")}>
                        Rouvrir
                      </button>
                    ) : null}
                  </div>
                ) : null}

                {devis.statut === "BROUILLON" ? (
                  <button
                    type="button"
                    className={`b-btn danger sm ${armed === "supprimer" ? "armed" : ""}`}
                    disabled={pending}
                    onClick={() => {
                      if (armed !== "supprimer") return setArmed("supprimer");
                      start(async () => {
                        const res = await supprimerDevis(devis.id);
                        if (!res.ok) return setError(res.error);
                        router.push("/admin/devis");
                        router.refresh();
                      });
                    }}
                    onBlur={() => setArmed(null)}
                  >
                    {armed === "supprimer" ? "Confirmer la suppression" : "Supprimer le brouillon"}
                  </button>
                ) : null}
              </div>
            </section>
          ) : (
            <p className="b-hint-sm">Enregistrez le brouillon pour pouvoir l’envoyer : par e-mail, par lien ou par WhatsApp.</p>
          )}
        </aside>
      </div>
    </>
  );
}
