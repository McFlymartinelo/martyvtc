"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { CLE_PRESET_DEVIS, type DevisPreset } from "@/components/admin/bureau/DevisEditor";
import { CourseDrawer, type DrawerState } from "@/components/admin/bureau/CourseDrawer";
import { parseDateHeureParis } from "@/lib/dates";
import { duree, eur, eur2, heure as heureCourte, versChampDate } from "@/components/admin/bureau/format";
import { useElectrique, useTarifs } from "@/components/providers/TarifsProvider";
import type { ClientMini } from "@/lib/admin-courses-shared";
import {
  LIEUX_FREQUENTS,
  calculerItineraire,
  chercherLieux,
  geocoder,
  lieuDepuisPoint,
  zoneDuLieu,
  type Itineraire,
  type Lieu,
} from "@/lib/itineraire";
import { energieCourse, estHiver, planifier } from "@/lib/vehicule-electrique";
import { labelZone, tarifierItineraire, type TypeCourse } from "@/lib/quote";

/* ---------- Leaflet, chargé à la demande depuis unpkg (pas de dépendance npm) ---------- */

type LatLng = { lat: number; lng: number };
type LLayer = { addTo(m: LMap): LLayer; remove(): void };
type LMarker = LLayer & { on(ev: "dragend", fn: (e: { target: { getLatLng(): LatLng } }) => void): LMarker };
type LPolyline = LLayer & { getBounds(): unknown };
type LMap = {
  setView(c: [number, number], z: number): LMap;
  fitBounds(b: unknown, o?: { padding: [number, number] }): void;
  on(ev: "click", fn: (e: { latlng: LatLng }) => void): void;
  remove(): void;
  invalidateSize(): void;
};
type Leaflet = {
  map(el: HTMLElement, o?: object): LMap;
  tileLayer(url: string, o?: object): LLayer;
  circle(c: [number, number], o: object): LLayer & { bindTooltip(t: string): LLayer };
  marker(c: [number, number], o: object): LMarker;
  polyline(c: [number, number][], o: object): LPolyline;
  divIcon(o: object): unknown;
};

const LEAFLET = "https://unpkg.com/leaflet@1.9.4/dist/leaflet";
let leafletPromise: Promise<Leaflet | null> | null = null;

function chargerLeaflet(): Promise<Leaflet | null> {
  const w = window as unknown as { L?: Leaflet };
  if (w.L) return Promise.resolve(w.L);
  leafletPromise ??= new Promise((resolve) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = `${LEAFLET}.css`;
    css.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
    css.crossOrigin = "";
    document.head.appendChild(css);
    const js = document.createElement("script");
    js.src = `${LEAFLET}.js`;
    js.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
    js.crossOrigin = "";
    js.onload = () => resolve(w.L ?? null);
    js.onerror = () => {
      leafletPromise = null;
      resolve(null);
    };
    document.head.appendChild(js);
  });
  return leafletPromise;
}

const VERT = "#173A2E";
const ROUGE = "#A8322A";
const LAITON = "#8C6A32";

/* ---------- page ---------- */

type Pt = "A" | "B";

export function CarteView({
  clients,
  initial,
}: {
  clients: ClientMini[];
  initial: { de?: string; a?: string; le?: string };
}) {
  const tarifs = useTarifs();
  const electrique = useElectrique();
  const router = useRouter();
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<{ L: Leaflet; map: LMap; marks: Partial<Record<Pt, LMarker>>; line?: LPolyline } | null>(null);
  const [carteKo, setCarteKo] = useState(false);

  const [A, setA] = useState<Lieu | null>(null);
  const [B, setB] = useState<Lieu | null>(null);
  const [route, setRoute] = useState<Itineraire | null>(null);
  const [calcEnCours, setCalcEnCours] = useState(false);

  const [dateHeure, setDateHeure] = useState(() => initial.le || versChampDate(new Date(Date.now() + 3600e3)).slice(0, 14) + "00");
  const [type, setType] = useState<TypeCourse>("ville");
  const [typeManuel, setTypeManuel] = useState(false);
  const [heures, setHeures] = useState(3);
  const [attente, setAttente] = useState(0);
  const [allerRetour, setAllerRetour] = useState(false);
  const [siege, setSiege] = useState(false);
  const [pax, setPax] = useState(1);
  const [copie, setCopie] = useState(false);
  const [drawer, setDrawer] = useState<DrawerState>(null);

  /* carte */
  useEffect(() => {
    let vivant = true;
    chargerLeaflet().then((L) => {
      if (!vivant || !mapEl.current) return;
      if (!L) {
        setCarteKo(true);
        return;
      }
      const map = L.map(mapEl.current, { zoomControl: true }).setView([48.8566, 2.3522], 11);
      // Tuiles OpenStreetMap : usage léger (un seul poste admin), attribution obligatoire.
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);
      L.circle([48.8566, 2.3522], { radius: 5600, color: VERT, weight: 1, fillOpacity: 0.04, dashArray: "4 4", interactive: false }).addTo(map);
      L.circle([48.8566, 2.3522], { radius: 13000, color: LAITON, weight: 1, fillOpacity: 0, dashArray: "4 4", interactive: false }).addTo(map);
      for (const [lat, lon] of [
        [49.0097, 2.5479],
        [48.7262, 2.3652],
      ] as const)
        L.circle([lat, lon], { radius: 4000, color: LAITON, weight: 1, fillOpacity: 0.05, interactive: false }).addTo(map);
      map.on("click", (e) => clicCarte.current(e.latlng));
      mapRef.current = { L, map, marks: {} };
      // les points déjà choisis avant le chargement de la carte
      majCarte.current();
    });
    return () => {
      vivant = false;
      mapRef.current?.map.remove();
      mapRef.current = null;
    };
  }, []);

  /* préremplissage depuis le formulaire de course (?de=…&a=…) */
  useEffect(() => {
    let vivant = true;
    (async () => {
      const [a, b] = await Promise.all([initial.de ? geocoder(initial.de) : null, initial.a ? geocoder(initial.a) : null]);
      if (!vivant) return;
      if (a) setA({ ...a, label: initial.de ?? a.label });
      if (b) setB({ ...b, label: initial.a ?? b.label });
    })();
    return () => {
      vivant = false;
    };
  }, [initial.de, initial.a]);

  /* itinéraire */
  useEffect(() => {
    if (!A || !B) {
      setRoute(null);
      return;
    }
    let vivant = true;
    setCalcEnCours(true);
    calculerItineraire(A, B).then((r) => {
      if (!vivant) return;
      setRoute(r);
      setCalcEnCours(false);
    });
    return () => {
      vivant = false;
    };
  }, [A, B]);

  const za = zoneDuLieu(A);
  const zb = zoneDuLieu(B);

  /* type déduit des zones, tant qu'il n'a pas été choisi à la main */
  useEffect(() => {
    if (typeManuel || !A || !B) return;
    setType([za, zb].some((z) => z === "cdg" || z === "orly" || z === "beauvais") ? "aeroport" : "ville");
  }, [za, zb, A, B, typeManuel]);

  /* marqueurs et trace */
  const majCarte = useRef(() => {});
  majCarte.current = () => {
    const m = mapRef.current;
    if (!m) return;
    const { L, map } = m;
    (["A", "B"] as Pt[]).forEach((k) => {
      const p = k === "A" ? A : B;
      m.marks[k]?.remove();
      delete m.marks[k];
      if (!p) return;
      const icon = L.divIcon({
        className: "",
        html: `<div class="b-pin" style="background:${k === "A" ? VERT : ROUGE}"><span>${k}</span></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
      });
      const mk = L.marker([p.lat, p.lon], { icon, draggable: true, title: k === "A" ? "Départ" : "Arrivée" }).addTo(map) as LMarker;
      mk.on("dragend", async (e) => {
        const ll = e.target.getLatLng();
        const lieu = await lieuDepuisPoint(ll.lat, ll.lng);
        (k === "A" ? setA : setB)(lieu);
      });
      m.marks[k] = mk;
    });
    m.line?.remove();
    m.line = undefined;
    if (route && A && B) {
      m.line = L.polyline(route.trace, { color: VERT, weight: 4, opacity: 0.85, dashArray: route.approx ? "6 6" : null }).addTo(map) as LPolyline;
      map.fitBounds(m.line.getBounds(), { padding: [50, 50] });
    } else if ((A && !B) || (B && !A)) {
      // un seul point : on le montre ; avec les deux, on attend l'itinéraire pour cadrer
      const p = (A ?? B)!;
      map.setView([p.lat, p.lon], 13);
    }
  };
  useEffect(() => majCarte.current(), [A, B, route]);

  /* clic sur la carte : départ s'il manque, sinon arrivée */
  const clicCarte = useRef<(ll: LatLng) => void>(() => {});
  clicCarte.current = async (ll) => {
    const lieu = await lieuDepuisPoint(ll.lat, ll.lng);
    if (!A) setA(lieu);
    else setB(lieu);
  };

  const prix =
    route || type === "disposition"
      ? tarifierItineraire({
          typeCourse: type,
          zoneDepart: za,
          zoneArrivee: zb,
          km: route?.km ?? 0,
          dateHeure,
          heuresDisposition: heures,
          attenteHeures: attente,
          allerRetour,
          siegeEnfant: siege,
        }, tarifs)
      : null;

  const h = Number(dateHeure.slice(11, 13));
  const pointe = (h >= 7 && h < 10) || (h >= 17 && h < 20);
  const minutes = route ? route.minutes * (pointe ? 1.2 : 1) : 0;
  const kmFactures = (route?.km ?? 0) * (allerRetour ? 2 : 1);
  // énergie et recharge du van électrique (Réglages), retour à vide compris
  const trajet = {
    typeCourse: type,
    kilometres: type === "disposition" ? null : kmFactures,
    dureeMinutes: type === "disposition" ? heures * 60 : Math.round(minutes * (allerRetour ? 2 : 1) + attente * 60),
    commentaire: allerRetour ? "Aller-retour" : null,
  };
  const dateCourse = parseDateHeureParis(dateHeure);
  const dateOk = !Number.isNaN(dateCourse.getTime());
  const energie = dateOk && prix ? energieCourse(trajet, dateCourse, electrique) : null;
  const etape = dateOk && prix ? planifier([{ ...trajet, id: "carte", dateHeure: dateCourse }], electrique)[0] : null;

  const court = (l: Lieu | null) => l?.label.split(",")[0] ?? "";
  const jour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(dateHeure));
  const heureTxt = `${h} h${dateHeure.slice(14, 16) === "00" ? "" : ` ${dateHeure.slice(14, 16)}`}`;

  const message = prix
    ? type === "disposition"
      ? `Bonjour, pour une mise à disposition de ${heures} h le ${jour} à ${heureTxt} : ${eur(prix.totalCents)} TTC, prix fixe. Acompte de ${eur2(prix.acompteCents)} pour réserver. Marty`
      : `Bonjour, pour ${court(A)} → ${court(B)}${allerRetour ? " (aller-retour)" : ""} le ${jour} à ${heureTxt} : ${eur(prix.totalCents)} TTC, prix fixe. Acompte de ${eur2(prix.acompteCents)} pour réserver. Marty`
    : "";

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      /* presse-papiers refusé : le texte reste visible et sélectionnable */
    }
  };

  const creerCourse = () => {
    if (!prix) return;
    setDrawer({
      mode: "creer",
      preset: {
        dateHeure,
        typeCourse: type,
        zoneDepart: za ?? "paris",
        zoneArrivee: zb ?? za ?? "paris",
        depart: A?.label ?? "",
        arrivee: type === "disposition" ? B?.label ?? "Mise à disposition" : B?.label ?? "",
        montantEuros: String(prix.totalCents / 100),
        kilometres: route ? String(Math.round(kmFactures)) : "",
        dureeMinutes: type === "disposition" || route ? String(trajet.dureeMinutes) : "",
        heuresDisposition: String(heures),
        nombrePassagers: String(pax),
        siegeEnfant: siege,
        commentaire: allerRetour ? "Aller-retour" : attente ? `Attente prévue : ${attente} h` : "",
      },
    });
  };

  const faireDevis = () => {
    if (!prix) return;
    const preset: DevisPreset = {
      objet:
        type === "disposition"
          ? `Mise à disposition, ${heures} h, ${jour} à ${heureTxt}`
          : `${court(A)} → ${court(B)}${allerRetour ? " (aller-retour)" : ""}, ${jour} à ${heureTxt}`,
      dateHeure,
      typeCourse: type,
      zoneDepart: za ?? "",
      zoneArrivee: zb ?? "",
      depart: A?.label ?? "",
      arrivee: B?.label ?? "",
      kilometres: route ? Math.round(kmFactures) : undefined,
      dureeMinutes: type === "disposition" || route ? trajet.dureeMinutes : undefined,
      nombrePassagers: pax,
      heuresDisposition: heures,
      siegeEnfant: siege,
      lignes: prix.lignes.map((l) => ({ libelle: l.libelle, quantite: 1, prixUnitaireCents: l.cents })),
    };
    sessionStorage.setItem(CLE_PRESET_DEVIS, JSON.stringify(preset));
    router.push("/admin/devis/nouveau");
  };

  const inverser = () => {
    setA(B);
    setB(A);
  };

  return (
    <>
      <PageHead title="Carte & tarif" />
      <div className="b-page b-carte">
        <div className="b-card b-map-card">
          <div ref={mapEl} className="b-map" aria-label="Carte de l’itinéraire. Cliquez pour placer le départ puis l’arrivée." />
          {carteKo ? (
            <div className="b-map-ko">
              La carte n’a pas pu se charger. Le calcul reste possible avec les adresses : la distance vient du service
              d’itinéraire, ou d’une estimation à vol d’oiseau.
            </div>
          ) : null}
          <p className="b-map-legend">
            <span style={{ borderColor: VERT }} /> Paris (forfait)
            <span style={{ borderColor: LAITON }} /> Petite couronne et aéroports · Cliquez sur la carte pour placer un point,
            faites glisser un repère pour l’ajuster.
          </p>
        </div>

        <div className="b-carte-side">
          <section className="b-card">
            <div className="b-card-b b-fg">
              <ChampLieu id="A" label="Départ" valeur={A} onPick={setA} />
              <div style={{ display: "flex", justifyContent: "flex-end", margin: "-6px 0 -10px" }}>
                <button type="button" className="b-btn ghost sm" onClick={inverser} disabled={!A || !B} aria-label="Inverser départ et arrivée">
                  ⇅ Inverser
                </button>
              </div>
              <ChampLieu id="B" label={type === "disposition" ? "Destination (facultatif)" : "Arrivée"} valeur={B} onPick={setB} />

              <div className="b-fg c2">
                <div className="b-f">
                  <label htmlFor="ct-date">Date et heure</label>
                  <input id="ct-date" type="datetime-local" value={dateHeure} onChange={(e) => setDateHeure(e.target.value)} />
                </div>
                <div className="b-f">
                  <label htmlFor="ct-type">Type</label>
                  <select
                    id="ct-type"
                    value={type}
                    onChange={(e) => {
                      setType(e.target.value as TypeCourse);
                      setTypeManuel(true);
                    }}
                  >
                    <option value="ville">En ville</option>
                    <option value="aeroport">Aéroport</option>
                    <option value="disposition">Mise à disposition</option>
                  </select>
                </div>
              </div>
              <div className="b-fg c3">
                <div className="b-f">
                  <label htmlFor="ct-pax">Passagers</label>
                  <input id="ct-pax" type="number" min={1} max={8} value={pax} onChange={(e) => setPax(Number(e.target.value) || 1)} />
                </div>
                {type === "disposition" ? (
                  <div className="b-f">
                    <label htmlFor="ct-h">Heures</label>
                    <input
                      id="ct-h"
                      type="number"
                      min={tarifs.dispositionMinimumHeures}
                      max={16}
                      value={heures}
                      onChange={(e) => setHeures(Number(e.target.value) || tarifs.dispositionMinimumHeures)}
                    />
                  </div>
                ) : (
                  <div className="b-f">
                    <label htmlFor="ct-att">Attente (h)</label>
                    <input id="ct-att" type="number" min={0} max={12} step={0.5} value={attente} onChange={(e) => setAttente(Number(e.target.value) || 0)} />
                  </div>
                )}
                <div className="b-f" style={{ justifyContent: "flex-end", gap: 6 }}>
                  {type !== "disposition" ? (
                    <label className="b-check">
                      <input type="checkbox" checked={allerRetour} onChange={(e) => setAllerRetour(e.target.checked)} /> Aller-retour
                    </label>
                  ) : null}
                  <label className="b-check">
                    <input type="checkbox" checked={siege} onChange={(e) => setSiege(e.target.checked)} /> Siège enfant
                  </label>
                </div>
              </div>
            </div>
          </section>

          <section className="b-card" aria-live="polite">
            <div className="b-card-h">
              <h3>Le prix</h3>
              <small>
                {prix ? prix.mode : ""}
                {prix?.estNuit ? " · nuit" : ""}
              </small>
            </div>
            <div className="b-card-b">
              {!prix ? (
                <div className="b-empty" style={{ padding: "18px 0" }}>
                  {calcEnCours ? "Calcul de l’itinéraire…" : "Choisissez un départ et une arrivée, dans les champs ou sur la carte."}
                </div>
              ) : (
                <>
                  <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
                    <div>
                      <div className="b-big-price num">{eur(prix.totalCents)}</div>
                      <div style={{ fontSize: 13.5, color: "var(--b-ink-3)", marginTop: 6, lineHeight: 1.5 }}>
                        {eur2(prix.htCents)} HT · TVA {tarifs.tvaPourcent} % {eur2(prix.tvaCents)}
                        <br />
                        acompte : <b className="num" style={{ color: "var(--b-ink)", fontWeight: 500 }}>{eur2(prix.acompteCents)}</b>
                      </div>
                    </div>
                    <div className="b-stamp green">
                      <span>
                        PRIX<b>FIXE</b>
                        {prix.mode === "Forfait" ? "forfait" : "annoncé"}
                      </span>
                    </div>
                  </div>

                  <div className="b-metrics">
                    <div>
                      <small>Distance{allerRetour ? " (A/R)" : ""}</small>
                      <b className="num">{route ? `${kmFactures.toFixed(1).replace(".", ",")} km` : "—"}</b>
                    </div>
                    <div>
                      <small>Durée{pointe && route ? " (pointe)" : ""}</small>
                      <b className="num">{type === "disposition" ? `${heures} h` : route ? duree(Math.round(minutes)) : "—"}</b>
                    </div>
                    <div>
                      <small>Prix au km</small>
                      <b className="num">{kmFactures ? eur2(Math.round(prix.totalCents / kmFactures)) : "—"}</b>
                    </div>
                  </div>

                  <div style={{ marginTop: 8 }}>
                    {prix.lignes.map((l) => (
                      <div key={l.libelle} className="b-row" style={{ fontSize: 14 }}>
                        <span>{l.libelle}</span>
                        <b className="num">{eur2(l.cents)}</b>
                      </div>
                    ))}
                  </div>
                  <p style={{ fontSize: 13, color: "var(--b-ink-3)", marginTop: 10, lineHeight: 1.5 }}>
                    Zones : {za ? labelZone(za) : "hors grille"} → {zb ? labelZone(zb) : B ? "hors grille" : "—"}.
                    {route?.approx ? " Distance estimée à vol d’oiseau (service d’itinéraire indisponible)." : ""}
                  </p>

                  {energie && etape ? (
                    <div style={{ marginTop: 8 }}>
                      <div className="b-sect">Le van électrique{estHiver(dateCourse) ? " (hiver)" : ""}</div>
                      <div className="b-row" style={{ fontSize: 14 }}>
                        <span>Énergie, {Math.round(energie.km + energie.kmVide)} km dont {Math.round(energie.kmVide)} à vide</span>
                        <b className="num">{Math.round(energie.kwh)} kWh · {eur2(energie.coutHtCents)} HT</b>
                      </div>
                      <div className="b-row" style={{ fontSize: 14 }}>
                        <span>Marge avant autres charges</span>
                        <b className="num">≈ {eur2(prix.htCents - energie.coutHtCents)} HT</b>
                      </div>
                      <div className="b-row" style={{ fontSize: 14 }}>
                        <span>Batterie au retour (parti plein)</span>
                        <b className="num">{etape.batterieApres} %</b>
                      </div>
                      {etape.enRouteMinutes || etape.rechargeMinutes ? (
                        <div className="b-row" style={{ fontSize: 14 }}>
                          <span>Recharge à prévoir</span>
                          <b className="num">
                            {[etape.enRouteMinutes ? `${duree(etape.enRouteMinutes)} en route` : null, etape.rechargeMinutes ? `${duree(etape.rechargeMinutes)} après` : null].filter(Boolean).join(" · ")}
                          </b>
                        </div>
                      ) : null}
                      <div className="b-row" style={{ fontSize: 14 }}>
                        <span>Van de nouveau prêt</span>
                        <b className="num">{heureCourte(new Date(etape.finOccupation))}</b>
                      </div>
                    </div>
                  ) : null}

                  <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                    <button type="button" className="b-btn" style={{ flex: 1, justifyContent: "center" }} onClick={creerCourse}>
                      Créer la course
                    </button>
                    <button type="button" className="b-btn line" style={{ flex: 1, justifyContent: "center" }} onClick={faireDevis}>
                      Faire un devis
                    </button>
                  </div>
                  <button type="button" className="b-btn ghost sm" style={{ width: "100%", justifyContent: "center", marginTop: 6 }} onClick={copier}>
                    {copie ? "Message copié" : "Copier le prix pour un SMS"}
                  </button>
                  <p className="b-sms">{message}</p>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
      <CourseDrawer state={drawer} clients={clients} onChange={setDrawer} />
    </>
  );
}

/* ---------- champ d'adresse avec suggestions ---------- */

function ChampLieu({ id, label, valeur, onPick }: { id: Pt; label: string; valeur: Lieu | null; onPick: (l: Lieu) => void }) {
  const [texte, setTexte] = useState(valeur?.label ?? "");
  const [items, setItems] = useState<Lieu[]>([]);
  const [ouvert, setOuvert] = useState(false);
  const [actif, setActif] = useState(-1);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const ctrl = useRef<AbortController>();

  useEffect(() => setTexte(valeur?.label ?? ""), [valeur]);

  const chercher = useCallback((q: string) => {
    clearTimeout(timer.current);
    const locaux = LIEUX_FREQUENTS.filter((l) => !q || l.label.toLowerCase().includes(q.toLowerCase())).map((l) => ({ ...l, sub: "lieu fréquent" }));
    setItems(locaux);
    setActif(-1);
    if (q.trim().length < 3) return;
    timer.current = setTimeout(async () => {
      ctrl.current?.abort();
      ctrl.current = new AbortController();
      try {
        const res = await chercherLieux(q, ctrl.current.signal);
        setItems([...locaux.slice(0, 2), ...res]);
      } catch {
        /* requête annulée ou hors ligne : on garde les lieux fréquents */
      }
    }, 280);
  }, []);

  const choisir = (l: Lieu) => {
    onPick(l);
    setTexte(l.label);
    setOuvert(false);
  };

  const listId = `ct-list-${id}`;
  return (
    <div className="b-f b-ac">
      <label htmlFor={`ct-${id}`}>
        <span className="b-pin-mini" style={{ background: id === "A" ? VERT : ROUGE }}>
          {id}
        </span>{" "}
        {label}
      </label>
      <input
        id={`ct-${id}`}
        role="combobox"
        aria-expanded={ouvert && items.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Adresse, gare, aéroport, hôtel…"
        value={texte}
        onFocus={() => {
          setOuvert(true);
          chercher(texte === valeur?.label ? "" : texte);
        }}
        onChange={(e) => {
          setTexte(e.target.value);
          setOuvert(true);
          chercher(e.target.value);
        }}
        onBlur={() => setTimeout(() => setOuvert(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActif((i) => Math.min(items.length - 1, i + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActif((i) => Math.max(0, i - 1));
          } else if (e.key === "Enter" && items[actif >= 0 ? actif : 0]) {
            e.preventDefault();
            choisir(items[actif >= 0 ? actif : 0]);
          } else if (e.key === "Escape") {
            setOuvert(false);
          }
        }}
      />
      {ouvert && items.length ? (
        <ul id={listId} role="listbox" className="b-ac-list">
          {items.map((it, i) => (
            <li
              key={`${it.label}-${i}`}
              role="option"
              aria-selected={i === actif}
              className={i === actif ? "on" : ""}
              onMouseDown={(e) => {
                e.preventDefault();
                choisir(it);
              }}
            >
              {it.label}
              {it.sub ? <small>{it.sub}</small> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
