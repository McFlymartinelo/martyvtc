"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zones } from "@/config/tarifs";
import { estimerDevis, type TypeCourse } from "@/lib/quote";
import { useElectrique, useTarifs } from "@/components/providers/TarifsProvider";
import { calculerItineraire, geocoder, zoneDuLieu } from "@/lib/itineraire";
import { energieCourse } from "@/lib/vehicule-electrique";
import { whatsappDigits } from "@/lib/whatsapp";
import {
  changerStatut,
  encaisserSolde,
  reglerAnnulation,
  enregistrerCourse,
  supprimerCourse,
  type CourseInput,
} from "@/app/admin/courses/actions";
import {
  MODES,
  SOURCES,
  STATUTS,
  TYPES,
  aRembourser,
  initiales,
  nomClient,
  resteDu,
  type ClientMini,
  type CourseDTO,
} from "@/lib/admin-courses-shared";
import { duree, eur, eur2, heure, jourLong, versChampDate } from "@/components/admin/bureau/format";

export type DrawerState =
  | { mode: "voir"; course: CourseDTO }
  | { mode: "editer"; course: CourseDTO }
  | { mode: "creer"; preset?: CoursePreset }
  | null;

/** Valeurs de départ d'une nouvelle course (agenda, fiche client, carte & tarif). */
export type CoursePreset = Partial<{
  dateHeure: string;
  clientId: string;
  typeCourse: TypeCourse;
  zoneDepart: string;
  zoneArrivee: string;
  depart: string;
  arrivee: string;
  montantEuros: string;
  kilometres: string;
  dureeMinutes: string;
  heuresDisposition: string;
  nombrePassagers: string;
  siegeEnfant: boolean;
  commentaire: string;
}>;

export function CourseDrawer({
  state,
  clients,
  onChange,
}: {
  state: DrawerState;
  clients: ClientMini[];
  onChange: (s: DrawerState) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onChange(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onChange]);

  if (!state) return null;
  return (
    <>
      <div className="b-scrim" onClick={() => onChange(null)} aria-hidden />
      <div className="b-drawer" role="dialog" aria-modal="true" aria-labelledby="b-drawer-title">
        {state.mode === "voir" ? (
          <Fiche course={state.course} onChange={onChange} />
        ) : (
          <Formulaire
            key={state.mode === "editer" ? state.course.id : "new"}
            course={state.mode === "editer" ? state.course : undefined}
            preset={state.mode === "creer" ? state.preset : undefined}
            clients={clients}
            onChange={onChange}
          />
        )}
      </div>
    </>
  );
}

function Head({ title, onClose }: { title: React.ReactNode; onClose: () => void }) {
  return (
    <div className="b-drawer-h">
      <h3 id="b-drawer-title">{title}</h3>
      <button type="button" className="b-x" onClick={onClose} aria-label="Fermer">
        ×
      </button>
    </div>
  );
}

function enCours(c: CourseDTO, now = Date.now()) {
  const debut = new Date(c.dateHeure).getTime();
  return c.statut === "CONFIRMEE" && now >= debut && now <= debut + (c.dureeMinutes ?? 60) * 60000;
}

export function StatutChip({ course }: { course: CourseDTO }) {
  if (enCours(course)) return <span className="b-chip ENCOURS">En cours</span>;
  return <span className={`b-chip ${course.statut}`}>{STATUTS[course.statut]}</span>;
}

/* ------------------------------------------------------------------ */

function Fiche({ course: c, onChange }: { course: CourseDTO; onChange: (s: DrawerState) => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [armed, setArmed] = useState<"annuler" | "supprimer" | "rembourse" | "conserve" | null>(null);
  const reste = resteDu(c);
  const rembourser = aRembourser(c);
  const energie = energieCourse(c, new Date(c.dateHeure), useElectrique());
  const tel = c.passagerTelephone || c.client.telephone;
  const montant = c.montant ?? 0;

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, close = false) =>
    start(async () => {
      setError(undefined);
      const res = await fn();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setArmed(null);
      router.refresh();
      if (close) onChange(null);
    });

  const stamp =
    c.statut === "ANNULEE"
      ? { cls: "", txt: <>ANNULÉ</> }
      : montant && c.paye >= montant
        ? { cls: "green", txt: <>PAYÉ<b>100 %</b>soldé</> }
        : c.paye
          ? { cls: "", txt: <>ACOMPTE<b>{Math.round((c.paye / Math.max(1, montant)) * 100)} %</b>reçu</> }
          : { cls: "", txt: <>PRIX<b>FIXE</b>à régler</> };

  return (
    <>
      <Head title={<>Bon n° <span className="num">{c.numero}</span></>} onClose={() => onChange(null)} />
      <div className="b-drawer-b">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <StatutChip course={c} /> <span className="b-tag">{TYPES[c.typeCourse] ?? c.typeCourse}</span>
            {c.siegeEnfant ? <span className="b-tag">siège enfant</span> : null}
            <span className="b-tag">{SOURCES[c.source] ?? c.source}</span>
          </div>
          <div className={`b-stamp ${stamp.cls}`} style={{ margin: "-4px 6px -18px 0" }}>
            <span>{stamp.txt}</span>
          </div>
        </div>

        <div className="b-sect">Le trajet</div>
        <Row k="Le">
          {jourLong(c.dateHeure).replace(/^./, (l) => l.toUpperCase())}, {heure(c.dateHeure)}
        </Row>
        <Row k="Départ">{c.depart}</Row>
        <Row k="Arrivée">{c.arrivee}</Row>
        {c.kilometres || c.dureeMinutes ? (
          <Row k="Distance, durée">
            {c.kilometres ? `${c.kilometres} km` : "—"} · {c.dureeMinutes ? duree(c.dureeMinutes) : "—"}
          </Row>
        ) : null}
        <Row k="Énergie estimée">
          <span className="num">{Math.round(energie.kwh)} kWh · {eur2(energie.coutHtCents)} HT</span>
          <small style={{ color: "var(--b-ink-3)" }}> · {Math.round(energie.km + energie.kmVide)} km, retour à vide compris</small>
        </Row>
        {c.typeCourse === "disposition" && c.heuresDisposition ? <Row k="Durée réservée">{c.heuresDisposition} h</Row> : null}
        <Row k="Passagers, bagages">
          {c.nombrePassagers} · {c.nombreBagages}
        </Row>
        {c.numeroVol ? (
          <Row k="Vol">
            {c.numeroVol}
            {c.terminal ? ` · ${c.terminal}` : ""}{" "}
            <a
              href={`https://www.flightradar24.com/data/flights/${c.numeroVol.replace(/\s/g, "").toLowerCase()}`}
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: 13 }}
            >
              suivre
            </a>
          </Row>
        ) : null}
        {c.passagerNom ? (
          <Row k="Passager">
            {c.passagerNom}
            {c.passagerTelephone ? ` · ${c.passagerTelephone}` : ""}
          </Row>
        ) : null}
        {c.commentaire ? <Row k="Mot du client"><i>{c.commentaire}</i></Row> : null}
        {c.notesInternes ? <Row k="Notes internes"><i>{c.notesInternes}</i></Row> : null}

        <div className="b-sect">Le client</div>
        <div className="b-who" style={{ padding: "6px 0" }}>
          <div className="b-avatar">{initiales(c.client)}</div>
          <div>
            <Link href={`/admin/clients/${c.client.id}`} style={{ fontWeight: 600, color: "inherit" }}>{nomClient(c.client)}</Link>
            {c.client.societe ? `, ${c.client.societe}` : ""}
            <br />
            <span className="num" style={{ color: "var(--b-ink-3)", fontSize: 14 }}>
              {[c.client.telephone, c.client.email].filter(Boolean).join(" · ") || "pas de coordonnées"}
            </span>
          </div>
        </div>
        {c.client.notesClient ? (
          <p style={{ fontSize: 14, fontStyle: "italic", color: "var(--b-ink-2)", marginTop: 6 }}>
            « {c.client.notesClient} »
          </p>
        ) : null}
        <div className="b-actions">
          {tel ? (
            <>
              <a className="b-btn line sm" href={`tel:${tel}`}>Appeler</a>
              <a className="b-btn line sm" href={`sms:${tel}`}>SMS</a>
              <a className="b-btn line sm" href={`https://wa.me/${whatsappDigits(tel)}`} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            </>
          ) : null}
          <a
            className="b-btn line sm"
            target="_blank"
            rel="noreferrer"
            href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(c.depart)}&destination=${encodeURIComponent(c.arrivee)}`}
          >
            Itinéraire
          </a>
        </div>

        <div className="b-sect">Le règlement</div>
        <Row k="Prix TTC">{c.montant != null ? eur2(c.montant) : "non chiffré"}</Row>
        <Row k="Déjà réglé">
          {eur2(c.paye)}
          {c.modesPaiement.length ? (
            <small style={{ color: "var(--b-ink-3)" }}> · {c.modesPaiement.map((m) => MODES[m] ?? m).join(", ")}</small>
          ) : null}
        </Row>
        <Row k="Reste dû">
          <span className={reste && c.statut === "TERMINEE" ? "b-down" : ""} style={{ fontWeight: 600 }}>
            {eur2(reste)}
          </span>
        </Row>
        {reste > 0 && c.statut !== "EN_ATTENTE" ? (
          <div className="b-actions">
            {(["carte", "especes", "virement"] as const).map((m) => (
              <button
                key={m}
                type="button"
                className="b-btn line sm"
                disabled={pending}
                onClick={() => run(() => encaisserSolde(c.id, m))}
              >
                Encaissé : {MODES[m].toLowerCase()}
              </button>
            ))}
          </div>
        ) : null}

        {rembourser > 0 ? (
          <>
            <Row k="À rembourser">
              <span className="b-down" style={{ fontWeight: 600 }}>{eur2(rembourser)}</span>
            </Row>
            <p style={{ fontSize: 14, color: "var(--b-ink-2)", marginTop: 6 }}>
              {c.modesPaiement.includes("stripe")
                ? "Remboursez le paiement en ligne depuis Stripe : la fiche se met à jour toute seule. "
                : "Remboursez le client, puis notez-le ici. "}
              Annulation tardive : vos conditions permettent de garder l’acompte.
            </p>
            <div className="b-actions">
              {c.modesPaiement.includes("stripe") ? (
                <a className="b-btn line sm" href="https://dashboard.stripe.com/payments" target="_blank" rel="noreferrer">
                  Ouvrir Stripe
                </a>
              ) : null}
              {(["rembourse", "conserve"] as const).map((choix) => (
                <button
                  key={choix}
                  type="button"
                  className="b-btn line sm"
                  disabled={pending}
                  onClick={() => (armed === choix ? run(() => reglerAnnulation(c.id, choix)) : setArmed(choix))}
                >
                  {choix === "rembourse"
                    ? armed === choix ? "Confirmer : argent déjà rendu" : "Marquer remboursé"
                    : armed === choix ? "Confirmer : je garde l’acompte" : "Conserver l’acompte"}
                </button>
              ))}
            </div>
          </>
        ) : null}
        {c.statut === "ANNULEE" && c.acompteConserve && c.paye > 0 ? <Row k="Acompte">conservé, annulation tardive</Row> : null}

        {c.facture ? (
          <Row k="Facture">
            <Link href={`/admin/factures/${c.facture.id}`}>{c.facture.reference}</Link>
          </Row>
        ) : c.statut === "TERMINEE" && c.montant != null ? (
          <div className="b-actions" style={{ marginTop: 8 }}>
            <Link className="b-btn line sm" href={`/admin/factures?facturer=${c.id}`}>
              Facturer cette course
            </Link>
          </div>
        ) : null}

        {error ? <p className="b-error" style={{ marginTop: 14 }}>{error}</p> : null}
      </div>
      <div className="b-drawer-f">
        {c.statut === "EN_ATTENTE" ? (
          <>
            <Danger
              label="Refuser"
              armedLabel="Confirmer le refus"
              armed={armed === "annuler"}
              disabled={pending}
              onArm={() => setArmed("annuler")}
              onFire={() => run(() => changerStatut(c.id, "ANNULEE"))}
            />
            <button type="button" className="b-btn" disabled={pending} onClick={() => run(() => changerStatut(c.id, "CONFIRMEE"))}>
              Confirmer la course
            </button>
          </>
        ) : null}
        {c.statut === "CONFIRMEE" ? (
          <>
            <Danger
              label="Annuler"
              armedLabel="Confirmer l’annulation"
              armed={armed === "annuler"}
              disabled={pending}
              onArm={() => setArmed("annuler")}
              onFire={() => run(() => changerStatut(c.id, "ANNULEE"))}
            />
            <button type="button" className="b-btn" disabled={pending} onClick={() => run(() => changerStatut(c.id, "TERMINEE"))}>
              Marquer terminée
            </button>
          </>
        ) : null}
        {c.statut === "ANNULEE" ? (
          <>
            <Danger
              label="Supprimer"
              armedLabel="Supprimer définitivement"
              armed={armed === "supprimer"}
              disabled={pending}
              onArm={() => setArmed("supprimer")}
              onFire={() => run(() => supprimerCourse(c.id), true)}
            />
            <button type="button" className="b-btn line" disabled={pending} onClick={() => run(() => changerStatut(c.id, "CONFIRMEE"))}>
              Rétablir
            </button>
          </>
        ) : null}
        <button
          type="button"
          className="b-btn ghost"
          onClick={() => onChange({ mode: "creer", preset: { clientId: c.client.id } })}
        >
          Nouvelle pour ce client
        </button>
        <button type="button" className="b-btn ghost" onClick={() => onChange({ mode: "editer", course: c })}>
          Modifier
        </button>
      </div>
    </>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="b-row">
      <span>{k}</span>
      <b>{children}</b>
    </div>
  );
}

function Danger(props: {
  label: string;
  armedLabel: string;
  armed: boolean;
  disabled: boolean;
  onArm: () => void;
  onFire: () => void;
}) {
  return (
    <button
      type="button"
      className={`b-btn danger ${props.armed ? "armed" : ""}`}
      disabled={props.disabled}
      onClick={props.armed ? props.onFire : props.onArm}
      style={{ marginRight: "auto" }}
    >
      {props.armed ? props.armedLabel : props.label}
    </button>
  );
}

/* ------------------------------------------------------------------ */

type FormState = {
  clientId: string;
  nouveau: boolean;
  ncName: string;
  ncTel: string;
  ncEmail: string;
  dateHeure: string;
  typeCourse: TypeCourse;
  zoneDepart: string;
  zoneArrivee: string;
  depart: string;
  arrivee: string;
  montantEuros: string;
  kilometres: string;
  dureeMinutes: string;
  heuresDisposition: string;
  nombrePassagers: string;
  nombreBagages: string;
  numeroVol: string;
  terminal: string;
  siegeEnfant: boolean;
  statut: CourseDTO["statut"];
  source: string;
  commentaire: string;
  notesInternes: string;
};

function demainNeufHeures() {
  const d = new Date(Date.now() + 864e5);
  return `${versChampDate(d).slice(0, 10)}T09:00`;
}

function Formulaire({
  course,
  preset,
  clients,
  onChange,
}: {
  course?: CourseDTO;
  preset?: CoursePreset;
  clients: ClientMini[];
  onChange: (s: DrawerState) => void;
}) {
  const tarifs = useTarifs();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const s = (n: number | null | undefined) => (n == null ? "" : String(n));
  const [f, setF] = useState<FormState>(() => ({
    clientId: course?.client.id ?? preset?.clientId ?? "",
    nouveau: !course && !preset?.clientId && clients.length === 0,
    ncName: "",
    ncTel: "",
    ncEmail: "",
    dateHeure: course ? versChampDate(course.dateHeure) : preset?.dateHeure ?? demainNeufHeures(),
    typeCourse: (course?.typeCourse as TypeCourse) ?? preset?.typeCourse ?? "ville",
    zoneDepart: course?.zoneDepart ?? preset?.zoneDepart ?? "paris",
    zoneArrivee: course?.zoneArrivee ?? preset?.zoneArrivee ?? "paris",
    depart: course?.depart ?? preset?.depart ?? "",
    arrivee: course?.arrivee ?? preset?.arrivee ?? "",
    montantEuros: course?.montant != null ? String(course.montant / 100) : preset?.montantEuros ?? "",
    kilometres: course ? s(course.kilometres) : preset?.kilometres ?? "",
    dureeMinutes: course ? s(course.dureeMinutes) : preset?.dureeMinutes ?? "",
    heuresDisposition: s(course?.heuresDisposition ?? (Number(preset?.heuresDisposition) || 3)),
    nombrePassagers: s(course?.nombrePassagers ?? (Number(preset?.nombrePassagers) || 1)),
    nombreBagages: s(course?.nombreBagages ?? 0),
    numeroVol: course?.numeroVol ?? "",
    terminal: course?.terminal ?? "",
    siegeEnfant: course?.siegeEnfant ?? preset?.siegeEnfant ?? false,
    statut: course?.statut ?? "CONFIRMEE",
    source: course?.source ?? "tel",
    commentaire: course?.commentaire ?? preset?.commentaire ?? "",
    notesInternes: course?.notesInternes ?? "",
  }));
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((prev) => ({ ...prev, [k]: v }));
  const bind = (k: keyof FormState) => ({
    value: f[k] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      set(k, e.target.value as never),
  });

  const [calcul, setCalcul] = useState<string>();
  const calculerTrajet = async () => {
    setCalcul("Calcul de l’itinéraire…");
    const [a, b] = await Promise.all([geocoder(f.depart), geocoder(f.arrivee)]);
    if (!a || !b) {
      setCalcul(`Adresse introuvable : ${!a ? "départ" : "arrivée"}. Précisez-la ou passez par la carte.`);
      return;
    }
    const it = await calculerItineraire(a, b);
    const za = zoneDuLieu(a);
    const zb = zoneDuLieu(b);
    setF((prev) => ({
      ...prev,
      kilometres: String(Math.round(it.km)),
      dureeMinutes: String(Math.round(it.minutes)),
      zoneDepart: za ?? prev.zoneDepart,
      zoneArrivee: zb ?? prev.zoneArrivee,
      typeCourse:
        prev.typeCourse === "disposition" ? prev.typeCourse : [za, zb].some((z) => z === "cdg" || z === "orly" || z === "beauvais") ? "aeroport" : prev.typeCourse,
    }));
    setCalcul(
      `${a.label.split(",")[0]} → ${b.label.split(",")[0]} : ${Math.round(it.km)} km, ${duree(Math.round(it.minutes))}${it.approx ? " (estimation à vol d’oiseau)" : ""}` +
        (za && zb ? "" : ". Hors zones de la grille : le prix au kilomètre est sur la carte."),
    );
  };

  const devis = estimerDevis({
    typeCourse: f.typeCourse,
    zoneDepart: f.zoneDepart as (typeof zones)[number]["id"],
    zoneArrivee: f.zoneArrivee as (typeof zones)[number]["id"],
    dateHeure: f.dateHeure,
    heuresDisposition: Number(f.heuresDisposition) || 3,
    siegeEnfant: f.siegeEnfant,
  }, tarifs);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = (v: string) => (v === "" ? null : Number(v));
    const input: CourseInput = {
      clientId: f.nouveau ? undefined : f.clientId || undefined,
      nouveauClient: f.nouveau ? { name: f.ncName, telephone: f.ncTel, email: f.ncEmail } : undefined,
      dateHeure: f.dateHeure,
      typeCourse: f.typeCourse,
      zoneDepart: f.zoneDepart || null,
      zoneArrivee: f.zoneArrivee || null,
      depart: f.depart,
      arrivee: f.arrivee,
      montantEuros: f.montantEuros === "" ? devis.totalCents / 100 : Number(f.montantEuros),
      kilometres: n(f.kilometres),
      dureeMinutes: n(f.dureeMinutes),
      heuresDisposition: n(f.heuresDisposition),
      nombrePassagers: Number(f.nombrePassagers) || 1,
      nombreBagages: Number(f.nombreBagages) || 0,
      numeroVol: f.numeroVol,
      terminal: f.terminal,
      siegeEnfant: f.siegeEnfant,
      statut: f.statut,
      source: f.source as CourseInput["source"],
      commentaire: f.commentaire,
      notesInternes: f.notesInternes,
    };
    start(async () => {
      setError(undefined);
      const res = await enregistrerCourse(course?.id ?? null, input);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.refresh();
      onChange(null);
    });
  };

  return (
    <form onSubmit={submit} style={{ display: "contents" }}>
      <Head
        title={course ? <>Modifier le bon n° <span className="num">{course.numero}</span></> : "Nouvelle course"}
        onClose={() => onChange(null)}
      />
      <div className="b-drawer-b b-fg">
        <div className="b-f">
          <label htmlFor="cf-client">Client</label>
          {f.nouveau ? (
            <div className="b-box b-fg">
              <div className="b-f">
                <label htmlFor="cf-ncname">Nom</label>
                <input id="cf-ncname" {...bind("ncName")} required autoFocus />
              </div>
              <div className="b-fg c2">
                <div className="b-f">
                  <label htmlFor="cf-nctel">Téléphone</label>
                  <input id="cf-nctel" type="tel" {...bind("ncTel")} />
                </div>
                <div className="b-f">
                  <label htmlFor="cf-ncemail">E-mail (facultatif)</label>
                  <input id="cf-ncemail" type="email" {...bind("ncEmail")} />
                </div>
              </div>
              {clients.length ? (
                <button type="button" className="b-btn ghost sm" onClick={() => set("nouveau", false)}>
                  Choisir un client existant
                </button>
              ) : null}
            </div>
          ) : (
            <select
              id="cf-client"
              value={f.clientId}
              required
              onChange={(e) => (e.target.value === "__new" ? set("nouveau", true) : set("clientId", e.target.value))}
            >
              <option value="">Choisir…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {nomClient(c)}
                  {c.societe ? ` · ${c.societe}` : ""}
                  {c.telephone ? ` · ${c.telephone}` : ""}
                </option>
              ))}
              <option value="__new">+ Nouveau client…</option>
            </select>
          )}
        </div>

        <div className="b-fg c2">
          <div className="b-f">
            <label htmlFor="cf-date">Date et heure</label>
            <input id="cf-date" type="datetime-local" {...bind("dateHeure")} required />
          </div>
          <div className="b-f">
            <label htmlFor="cf-type">Type</label>
            <select id="cf-type" {...bind("typeCourse")}>
              {Object.entries(TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="b-fg c2">
          <div className="b-f">
            <label htmlFor="cf-zd">Zone de départ</label>
            <select id="cf-zd" {...bind("zoneDepart")}>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label} · {z.hint}
                </option>
              ))}
            </select>
          </div>
          <div className="b-f">
            <label htmlFor="cf-za">Zone d’arrivée</label>
            <select id="cf-za" {...bind("zoneArrivee")}>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label} · {z.hint}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="b-f">
          <label htmlFor="cf-dep">Adresse de départ</label>
          <input id="cf-dep" {...bind("depart")} required />
        </div>
        <div className="b-f">
          <label htmlFor="cf-arr">Adresse d’arrivée</label>
          <input id="cf-arr" {...bind("arrivee")} required />
        </div>
        {f.typeCourse !== "disposition" ? (
          <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap", marginTop: -4 }}>
            <button type="button" className="b-btn ghost sm" disabled={f.depart.trim().length < 3 || f.arrivee.trim().length < 3} onClick={calculerTrajet}>
              Calculer km et durée
            </button>
            <a
              className="b-link-sm"
              href={`/admin/carte?de=${encodeURIComponent(f.depart)}&a=${encodeURIComponent(f.arrivee)}&le=${encodeURIComponent(f.dateHeure)}`}
              target="_blank"
              rel="noreferrer"
            >
              Ouvrir sur la carte ↗
            </a>
            {calcul ? (
              <span role="status" style={{ fontSize: 13.5, color: "var(--b-ink-3)", flexBasis: "100%" }}>
                {calcul}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="b-fg c3">
          <div className="b-f">
            <label htmlFor="cf-prix">Prix TTC (€)</label>
            <input id="cf-prix" type="number" step="0.5" min="0" placeholder={String(devis.totalCents / 100)} {...bind("montantEuros")} />
            <button
              type="button"
              className="hint"
              style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer", textDecoration: "underline" }}
              onClick={() => set("montantEuros", String(devis.totalCents / 100))}
            >
              Prix de la carte : {eur(devis.totalCents)}
              {devis.estNuit ? " (nuit)" : ""}
            </button>
          </div>
          <div className="b-f">
            <label htmlFor="cf-km">Kilomètres</label>
            <input id="cf-km" type="number" min="0" {...bind("kilometres")} />
          </div>
          <div className="b-f">
            <label htmlFor="cf-min">Durée (min)</label>
            <input id="cf-min" type="number" min="0" {...bind("dureeMinutes")} />
          </div>
        </div>

        <div className="b-fg c3">
          <div className="b-f">
            <label htmlFor="cf-pax">Passagers</label>
            <input id="cf-pax" type="number" min="1" max="8" {...bind("nombrePassagers")} />
          </div>
          <div className="b-f">
            <label htmlFor="cf-bag">Bagages</label>
            <input id="cf-bag" type="number" min="0" max="12" {...bind("nombreBagages")} />
          </div>
          {f.typeCourse === "disposition" ? (
            <div className="b-f">
              <label htmlFor="cf-h">Heures réservées</label>
              <input id="cf-h" type="number" min="3" max="16" {...bind("heuresDisposition")} />
            </div>
          ) : (
            <div className="b-f">
              <label htmlFor="cf-vol">N° de vol / train</label>
              <input id="cf-vol" {...bind("numeroVol")} />
            </div>
          )}
        </div>
        {f.typeCourse === "aeroport" ? (
          <div className="b-f">
            <label htmlFor="cf-term">Terminal</label>
            <input id="cf-term" {...bind("terminal")} placeholder="T2E, Orly 4…" />
          </div>
        ) : null}

        <div className="b-fg c2">
          <div className="b-f">
            <label htmlFor="cf-st">Statut</label>
            <select id="cf-st" {...bind("statut")}>
              {Object.entries(STATUTS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="b-f">
            <label htmlFor="cf-src">Source</label>
            <select id="cf-src" {...bind("source")}>
              {Object.entries(SOURCES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
        <label className="b-check">
          <input type="checkbox" checked={f.siegeEnfant} onChange={(e) => set("siegeEnfant", e.target.checked)} /> Siège enfant
        </label>
        <div className="b-f">
          <label htmlFor="cf-com">Mot du client</label>
          <textarea id="cf-com" {...bind("commentaire")} />
        </div>
        <div className="b-f">
          <label htmlFor="cf-notes">Notes internes (jamais montrées au client)</label>
          <textarea id="cf-notes" {...bind("notesInternes")} />
        </div>
        {error ? <p className="b-error">{error}</p> : null}
      </div>
      <div className="b-drawer-f">
        <button type="button" className="b-btn ghost" onClick={() => (course ? onChange({ mode: "voir", course }) : onChange(null))}>
          Annuler
        </button>
        <button type="submit" className="b-btn" disabled={pending}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
    </form>
  );
}
