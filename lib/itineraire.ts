import type { ZoneId } from "@/config/tarifs";

/**
 * Géocodage (Photon, données OpenStreetMap) et itinéraire routier (OSRM).
 * Services publics gratuits, appelés depuis le navigateur de l'admin.
 * Sans réseau, la distance retombe sur une estimation à vol d'oiseau.
 */

export type Lieu = {
  label: string;
  sub?: string;
  lat: number;
  lon: number;
  postcode?: string;
  city?: string;
};

export type Itineraire = {
  km: number;
  minutes: number;
  /** [lat, lon] */
  trace: [number, number][];
  approx: boolean;
};

export const LIEUX_FREQUENTS: Lieu[] = [
  { label: "Aéroport Roissy-CDG, terminal 2E", lat: 49.0042, lon: 2.5711, postcode: "95700" },
  { label: "Aéroport Roissy-CDG, terminal 1", lat: 49.0147, lon: 2.5418, postcode: "95700" },
  { label: "Aéroport d’Orly", lat: 48.7262, lon: 2.3652, postcode: "94390" },
  { label: "Aéroport de Beauvais-Tillé", lat: 49.4545, lon: 2.1128, postcode: "60000" },
  { label: "Gare de Lyon, Paris 12e", lat: 48.8443, lon: 2.3743, postcode: "75012", city: "Paris" },
  { label: "Gare du Nord, Paris 10e", lat: 48.8809, lon: 2.3553, postcode: "75010", city: "Paris" },
  { label: "Gare Montparnasse, Paris 15e", lat: 48.8412, lon: 2.3208, postcode: "75015", city: "Paris" },
  { label: "Gare Saint-Lazare, Paris 8e", lat: 48.8763, lon: 2.3253, postcode: "75008", city: "Paris" },
  { label: "La Défense, Puteaux", lat: 48.8918, lon: 2.2389, postcode: "92800", city: "Puteaux" },
];

const PARIS = { lat: 48.8566, lon: 2.3522 };
const AEROPORTS: { zone: ZoneId; lat: number; lon: number; rayonKm: number }[] = [
  { zone: "cdg", lat: 49.0097, lon: 2.5479, rayonKm: 4.5 },
  { zone: "orly", lat: 48.7262, lon: 2.3652, rayonKm: 3.5 },
  { zone: "beauvais", lat: 49.4545, lon: 2.1128, rayonKm: 4 },
];

export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Zone tarifaire d'un lieu : aéroport par proximité, puis code postal, puis distance au centre. */
export function zoneDuLieu(lieu: Lieu | null | undefined): ZoneId | null {
  if (!lieu) return null;
  for (const a of AEROPORTS) if (distanceKm(lieu, a) < a.rayonKm) return a.zone;
  const cp = lieu.postcode ?? "";
  if (/^75/.test(cp)) return "paris";
  if (/^(92|93|94)/.test(cp)) return "banlieue";
  if (cp) return null;
  const d = distanceKm(lieu, PARIS);
  if (d < 5.6) return "paris";
  if (d < 13) return "banlieue";
  return null;
}

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    street?: string;
    housenumber?: string;
    postcode?: string;
    city?: string;
    county?: string;
    state?: string;
    type?: string;
  };
};

function depuisPhoton(f: PhotonFeature): Lieu {
  const p = f.properties;
  const rue = [p.housenumber, p.street].filter(Boolean).join(" ");
  const ville = [p.postcode, p.city ?? p.county].filter(Boolean).join(" ");
  const parts = [p.name && p.name !== rue ? p.name : null, rue || null, ville || null].filter(
    (x, i, a): x is string => !!x && a.indexOf(x) === i,
  );
  return {
    label: parts.join(", ") || "Lieu sans nom",
    sub: [p.type, p.state].filter(Boolean).join(" · "),
    lat: f.geometry.coordinates[1],
    lon: f.geometry.coordinates[0],
    postcode: p.postcode,
    city: p.city,
  };
}

export async function chercherLieux(q: string, signal?: AbortSignal): Promise<Lieu[]> {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lang=fr&lat=${PARIS.lat}&lon=${PARIS.lon}&bbox=1.4,48.1,3.6,49.6`;
  const r = await fetch(url, { signal });
  if (!r.ok) return [];
  const j = (await r.json()) as { features?: PhotonFeature[] };
  return (j.features ?? []).map(depuisPhoton);
}

export async function lieuDepuisPoint(lat: number, lon: number): Promise<Lieu> {
  const fallback: Lieu = { label: `${lat.toFixed(4)}, ${lon.toFixed(4)}`, lat, lon };
  try {
    const r = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}&lang=fr`);
    const j = (await r.json()) as { features?: PhotonFeature[] };
    return j.features?.[0] ? { ...depuisPhoton(j.features[0]), lat, lon } : fallback;
  } catch {
    return fallback;
  }
}

/** Premier résultat pour une adresse saisie librement (lieux fréquents d'abord). */
export async function geocoder(adresse: string): Promise<Lieu | null> {
  const q = adresse.trim();
  if (q.length < 3) return null;
  const connu = LIEUX_FREQUENTS.find((l) => l.label.toLowerCase() === q.toLowerCase());
  if (connu) return connu;
  try {
    return (await chercherLieux(q))[0] ?? null;
  } catch {
    return null;
  }
}

export async function calculerItineraire(a: Lieu, b: Lieu): Promise<Itineraire> {
  try {
    const r = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=full&geometries=geojson`,
    );
    const j = (await r.json()) as {
      routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
    };
    const route = j.routes?.[0];
    if (route) {
      return {
        km: route.distance / 1000,
        // OSRM ne connaît pas la circulation parisienne : +25 % est plus proche du réel
        minutes: (route.duration / 60) * 1.25,
        trace: route.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
        approx: false,
      };
    }
  } catch {
    /* routage indisponible : estimation ci-dessous */
  }
  const km = distanceKm(a, b) * 1.32;
  return { km, minutes: (km / 30) * 60 + 6, trace: [[a.lat, a.lon], [b.lat, b.lon]], approx: true };
}
