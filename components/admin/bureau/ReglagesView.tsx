"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { zones } from "@/config/tarifs";
import { CHAMPS_ENTREPRISE, renseigne, type Entreprise, type Reglages, type Tarifs } from "@/lib/reglages-shared";
import { enregistrerEntreprise, enregistrerFacturation, enregistrerTarifs, reinitialiserTarifs } from "@/app/admin/reglages/actions";

type Res = { ok: true } | { ok: false; error: string };

/** Enregistrement d'une carte : état, message, et rafraîchissement des pages. */
type Msg = { ok: boolean; texte: string } | undefined;

function useEnvoi(externe?: [Msg, (m: Msg) => void]) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const interne = useState<Msg>();
  const [msg, setMsg] = externe ?? interne;
  const envoyer = (fn: () => Promise<Res>, succes = "Enregistré.") =>
    start(async () => {
      setMsg(undefined);
      const r = await fn();
      setMsg(r.ok ? { ok: true, texte: succes } : { ok: false, texte: r.error });
      if (r.ok) router.refresh();
    });
  return { pending, msg, envoyer };
}

function Message({ msg }: { msg?: { ok: boolean; texte: string } }) {
  if (!msg) return null;
  return (
    <span className={msg.ok ? "b-ok" : "b-error"} role={msg.ok ? "status" : "alert"}>
      {msg.texte}
    </span>
  );
}

const versEuros = (c: number) => String(c / 100).replace(".", ",");
// champ vide : NaN, refusé par la validation (plutôt qu'un forfait à 0 €)
const versCents = (v: string) => (v.trim() ? Math.round(Number(v.replace(",", ".").replace(/\s/g, "")) * 100) : NaN);
const entier = (v: string) => (v.trim() ? Math.round(Number(v.replace(",", "."))) : NaN);

export function ReglagesView({ reglages, tarifsModifies }: { reglages: Reglages; tarifsModifies: boolean }) {
  // message gardé ici : la carte des tarifs est recréée quand les valeurs changent (retour aux tarifs d'origine)
  const msgTarifs = useState<Msg>();
  return (
    <>
      <PageHead
        title={
          <>
            Tarifs <i>&amp; réglages</i>
          </>
        }
      />
      <div className="b-page">
        <div className="b-reglages">
          <CarteGrille key={JSON.stringify(reglages.tarifs)} tarifs={reglages.tarifs} tarifsModifies={tarifsModifies} msgState={msgTarifs} />
          <div className="b-reglages-col">
            <CarteEntreprise entreprise={reglages.entreprise} />
            <CarteFacturation delais={reglages.facturation} />
          </div>
        </div>
      </div>
    </>
  );
}

const OPTIONS: { cle: keyof Omit<Tarifs, "grille" | "tvaPourcent">; label: string; unite: string; cents: boolean }[] = [
  { cle: "priseEnChargeCents", label: "Prise en charge", unite: "€", cents: true },
  { cle: "prixKmCents", label: "Prix au kilomètre", unite: "€/km", cents: true },
  { cle: "courseMinimumCents", label: "Course minimum", unite: "€", cents: true },
  { cle: "attenteHeureCents", label: "Attente", unite: "€/h", cents: true },
  { cle: "dispositionHeureCents", label: "Mise à disposition", unite: "€/h", cents: true },
  { cle: "dispositionMinimumHeures", label: "Minimum mise à dispo.", unite: "h", cents: false },
  { cle: "supplementNuitPourcent", label: "Supplément nuit", unite: "%", cents: false },
  { cle: "nuitDebutHeure", label: "Nuit à partir de", unite: "h", cents: false },
  { cle: "nuitFinHeure", label: "Jusqu’à", unite: "h", cents: false },
  { cle: "retourRemisePourcent", label: "Remise sur le retour", unite: "%", cents: false },
  { cle: "siegeEnfantCents", label: "Siège enfant", unite: "€", cents: true },
  { cle: "prixReservationDefautCents", label: "Prix hors grille (site)", unite: "€", cents: true },
];

function CarteGrille({ tarifs, tarifsModifies, msgState }: { tarifs: Tarifs; tarifsModifies: boolean; msgState: [Msg, (m: Msg) => void] }) {
  const { pending, msg, envoyer } = useEnvoi(msgState);
  const [grille, setGrille] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(tarifs.grille).map(([k, v]) => [k, versEuros(v)])));
  const [opts, setOpts] = useState<Record<string, string>>(() =>
    Object.fromEntries(OPTIONS.map((o) => [o.cle, o.cents ? versEuros(tarifs[o.cle]) : String(tarifs[o.cle])])),
  );
  const [confirmer, setConfirmer] = useState(false);

  const enregistrer = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      grille: Object.fromEntries(Object.entries(grille).map(([k, v]) => [k, versCents(v)])),
      ...Object.fromEntries(OPTIONS.map((o) => [o.cle, o.cents ? versCents(opts[o.cle]) : entier(opts[o.cle])])),
    };
    envoyer(() => enregistrerTarifs(payload), "Tarifs enregistrés : site public, carte et devis sont à jour.");
  };

  return (
    <form className="b-card" onSubmit={enregistrer}>
      <div className="b-card-h">
        <h3>La carte : forfaits par zone</h3>
        <small>TTC, prix de jour</small>
      </div>
      <div className="b-card-b">
        <div className="b-scroll-x">
          <table className="b-table b-grille">
            <thead>
              <tr>
                <th />
                {zones.map((z) => (
                  <th key={z.id} className="r">
                    {z.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {zones.map((a, i) => (
                <tr key={a.id}>
                  <th scope="row">{a.label}</th>
                  {zones.map((b, j) => {
                    const k = [a.id, b.id].sort().join("-");
                    return j < i ? (
                      <td key={b.id} className="vide" />
                    ) : (
                      <td key={b.id} className="r">
                        <input
                          aria-label={`Forfait ${a.label} – ${b.label}, en euros`}
                          inputMode="decimal"
                          value={grille[k] ?? ""}
                          onChange={(e) => setGrille((g) => ({ ...g, [k]: e.target.value }))}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="b-hint-sm">Ces prix alimentent le site public (page Tarifs, estimation, réservation), la carte et les devis. Hors zones, on applique le tarif au kilomètre.</p>

        <div className="b-sect">Tarif au kilomètre &amp; options</div>
        <div className="b-fg c3">
          {OPTIONS.map((o) => (
            <div key={o.cle} className="b-f">
              <label htmlFor={`t-${o.cle}`}>{o.label}</label>
              <div className="b-unite">
                <input id={`t-${o.cle}`} inputMode="decimal" value={opts[o.cle]} onChange={(e) => setOpts((s) => ({ ...s, [o.cle]: e.target.value }))} />
                <span>{o.unite}</span>
              </div>
            </div>
          ))}
        </div>
        <p className="b-hint-sm">TVA fixée à {tarifs.tvaPourcent} % (transport de personnes). Les devis et factures déjà émis gardent leurs prix.</p>

        <div className="b-actions-row" style={{ marginTop: 16, alignItems: "center" }}>
          <button type="submit" className="b-btn" disabled={pending}>
            {pending ? "…" : "Enregistrer les tarifs"}
          </button>
          {tarifsModifies ? (
            confirmer ? (
              <button type="button" className="b-btn danger sm" disabled={pending} onClick={() => envoyer(() => reinitialiserTarifs(), "Tarifs d’origine rétablis.")}>
                Confirmer le retour aux tarifs d’origine
              </button>
            ) : (
              <button type="button" className="b-btn ghost sm" onClick={() => setConfirmer(true)}>
                Revenir aux tarifs d’origine
              </button>
            )
          ) : null}
          <Message msg={msg} />
        </div>
      </div>
    </form>
  );
}

function CarteEntreprise({ entreprise }: { entreprise: Entreprise }) {
  const { pending, msg, envoyer } = useEnvoi();
  // les « [À COMPLÉTER…] » de config/legal.ts s'affichent comme des champs vides
  const [f, setF] = useState<Record<string, string>>(() => Object.fromEntries(CHAMPS_ENTREPRISE.map((c) => [c.cle, renseigne(entreprise[c.cle]) ?? ""])));
  const manquants = CHAMPS_ENTREPRISE.filter((c) => !["rcs", "iban", "bic"].includes(c.cle) && !f[c.cle].trim()).length;

  return (
    <form
      className="b-card"
      onSubmit={(e) => {
        e.preventDefault();
        envoyer(() => enregistrerEntreprise(f), "Mentions enregistrées : devis, factures et pages légales sont à jour.");
      }}
    >
      <div className="b-card-h">
        <h3>L’entreprise</h3>
        <small>mentions sur devis, factures et pages légales</small>
      </div>
      <div className="b-card-b b-fg c2">
        {CHAMPS_ENTREPRISE.map((c) => (
          <div key={c.cle} className="b-f" style={c.large ? { gridColumn: "1 / -1" } : undefined}>
            <label htmlFor={`e-${c.cle}`}>{c.label}</label>
            <input id={`e-${c.cle}`} value={f[c.cle]} onChange={(e) => setF((s) => ({ ...s, [c.cle]: e.target.value }))} placeholder={c.aide} />
          </div>
        ))}
        <div className="b-actions-row" style={{ gridColumn: "1 / -1", alignItems: "center" }}>
          <button type="submit" className="b-btn" disabled={pending}>
            {pending ? "…" : "Enregistrer"}
          </button>
          {manquants ? <span className="b-hint-sm" style={{ margin: 0 }}>{manquants} mention{manquants > 1 ? "s" : ""} encore à compléter avant l’ouverture.</span> : null}
          <Message msg={msg} />
        </div>
      </div>
    </form>
  );
}

function CarteFacturation({ delais }: { delais: Reglages["facturation"] }) {
  const { pending, msg, envoyer } = useEnvoi();
  const [part, setPart] = useState(String(delais.delaiParticulierJours));
  const [pro, setPro] = useState(String(delais.delaiProJours));
  return (
    <form
      className="b-card"
      onSubmit={(e) => {
        e.preventDefault();
        envoyer(() => enregistrerFacturation({ delaiParticulierJours: entier(part), delaiProJours: entier(pro) }));
      }}
    >
      <div className="b-card-h">
        <h3>Facturation</h3>
        <small>délais de paiement proposés</small>
      </div>
      <div className="b-card-b b-fg c2">
        <div className="b-f">
          <label htmlFor="f-part">Client particulier</label>
          <div className="b-unite">
            <input id="f-part" inputMode="numeric" value={part} onChange={(e) => setPart(e.target.value)} />
            <span>jours</span>
          </div>
          <span className="hint">0 = payable à réception</span>
        </div>
        <div className="b-f">
          <label htmlFor="f-pro">Client professionnel</label>
          <div className="b-unite">
            <input id="f-pro" inputMode="numeric" value={pro} onChange={(e) => setPro(e.target.value)} />
            <span>jours</span>
          </div>
          <span className="hint">60 jours au plus (loi)</span>
        </div>
        <div className="b-actions-row" style={{ gridColumn: "1 / -1", alignItems: "center" }}>
          <button type="submit" className="b-btn" disabled={pending}>
            {pending ? "…" : "Enregistrer"}
          </button>
          <Message msg={msg} />
        </div>
      </div>
    </form>
  );
}
