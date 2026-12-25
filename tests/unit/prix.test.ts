import { describe, expect, it } from "vitest";
import { zones } from "@/config/tarifs";
import { estimerDevis, estNuit, tarifierItineraire } from "@/lib/quote";
import { CLES_GRILLE, TARIFS_DEFAUT, prixAppel } from "@/lib/reglages-shared";

const JOUR = "2030-01-15T14:00";
const NUIT = "2030-01-15T23:30";
// tarifs figés : changer les prix dans config/tarifs.ts ne doit pas casser les tests
const T = {
  ...TARIFS_DEFAUT,
  grille: { ...TARIFS_DEFAUT.grille, "cdg-paris": 6500 },
  supplementNuitPourcent: 15,
  nuitDebutHeure: 22,
  nuitFinHeure: 6,
  siegeEnfantCents: 500,
  dispositionHeureCents: 7000,
  dispositionMinimumHeures: 3,
  priseEnChargeCents: 1000,
  prixKmCents: 190,
  courseMinimumCents: 3500,
  attenteHeureCents: 4000,
  retourRemisePourcent: 10,
  tvaPourcent: 10,
};

describe("grille des forfaits", () => {
  it("a un prix pour chaque paire de zones", () => {
    expect(Object.keys(TARIFS_DEFAUT.grille).sort()).toEqual([...CLES_GRILLE].sort());
  });

  it("donne le même prix dans les deux sens", () => {
    for (const a of zones)
      for (const b of zones) {
        const prix = (zoneDepart: typeof a.id, zoneArrivee: typeof a.id) =>
          estimerDevis({ typeCourse: "ville", zoneDepart, zoneArrivee, dateHeure: JOUR }, T).totalCents;
        expect(prix(a.id, b.id)).toBe(prix(b.id, a.id));
      }
  });

  it("calcule le prix d'appel aéroport sans les trajets entre aéroports", () => {
    const grille = { "paris-paris": 3500, "cdg-paris": 6500, "orly-paris": 5500, "cdg-cdg": 100, "cdg-orly": 200 };
    expect(prixAppel({ ...T, grille })).toMatchObject({ ville: 3500, aeroport: 5500 });
  });
});

describe("supplément nuit", () => {
  it.each([
    ["2030-01-15T21:59", false],
    ["2030-01-15T22:00", true],
    ["2030-01-16T05:59", true],
    ["2030-01-16T06:00", false],
  ])("heure de Paris saisie %s : %s", (date, attendu) => expect(estNuit(date, T)).toBe(attendu));

  it.each([
    ["2030-01-15T20:59:00Z", false], // 21 h 59, hiver
    ["2030-01-15T21:00:00Z", true], // 22 h
    ["2030-07-15T19:59:00Z", false], // 21 h 59, été
    ["2030-07-15T20:00:00Z", true], // 22 h
  ])("instant UTC %s converti à Paris : %s", (date, attendu) => {
    expect(estNuit(date, T)).toBe(attendu);
    expect(estNuit(new Date(date), T)).toBe(attendu);
  });

  it("ne s'applique pas sans date", () => expect(estNuit(null, T)).toBe(false));
});

describe("estimation d'une réservation", () => {
  const cdg = { typeCourse: "aeroport", zoneDepart: "paris", zoneArrivee: "cdg" } as const;

  it("applique le forfait, la nuit puis le siège enfant", () => {
    expect(estimerDevis({ ...cdg, dateHeure: JOUR }, T).totalCents).toBe(6500);
    expect(estimerDevis({ ...cdg, dateHeure: NUIT, siegeEnfant: true }, T)).toMatchObject({
      baseCents: 6500,
      supplementNuitCents: 975,
      siegeEnfantCents: 500,
      totalCents: 7975,
      estNuit: true,
    });
  });

  it("utilise le prix par défaut hors grille", () => {
    expect(estimerDevis({ ...cdg, dateHeure: JOUR }, { ...T, grille: {}, prixReservationDefautCents: 4500 }).totalCents).toBe(4500);
  });

  it("facture au moins le minimum d'heures de mise à disposition", () => {
    const h = (heuresDisposition?: number) =>
      estimerDevis({ ...cdg, typeCourse: "disposition", dateHeure: JOUR, heuresDisposition }, T).totalCents;
    expect([h(), h(2), h(5)]).toEqual([21000, 21000, 35000]);
  });
});

describe("prix d'un itinéraire sur la carte", () => {
  const base = { typeCourse: "ville", zoneDepart: null, zoneArrivee: null, km: 20, dateHeure: JOUR } as const;

  it("compte prise en charge et kilomètres hors forfait, avec un minimum", () => {
    expect(tarifierItineraire(base, T)).toMatchObject({ mode: "Au kilomètre", totalCents: 4800, htCents: 4364, tvaCents: 436 });
    expect(tarifierItineraire({ ...base, km: 5 }, T).totalCents).toBe(3500);
  });

  it("préfère le forfait quand les deux zones sont connues", () => {
    expect(tarifierItineraire({ ...base, zoneDepart: "cdg", zoneArrivee: "paris" }, T)).toMatchObject({ mode: "Forfait", totalCents: 6500 });
  });

  it("remise le retour, mais jamais une mise à disposition", () => {
    expect(tarifierItineraire({ ...base, zoneDepart: "cdg", zoneArrivee: "paris", allerRetour: true }, T).totalCents).toBe(12350);
    expect(tarifierItineraire({ ...base, typeCourse: "disposition", allerRetour: true }, T).totalCents).toBe(21000);
  });

  it("arrondit à 0,50 € et garde des lignes dont la somme fait le total", () => {
    for (const km of [17.3, 23.7, 41.1])
      for (const dateHeure of [JOUR, NUIT])
        for (const allerRetour of [false, true]) {
          const r = tarifierItineraire({ ...base, km, dateHeure, allerRetour, attenteHeures: 0.5, siegeEnfant: true }, T);
          expect(r.totalCents % 50).toBe(0);
          expect(r.lignes.reduce((s, l) => s + l.cents, 0)).toBe(r.totalCents);
          expect(r.htCents + r.tvaCents).toBe(r.totalCents);
        }
  });
});

it("accepte une plage de nuit qui commence à minuit", () => {
  const t = { ...T, nuitDebutHeure: 0, nuitFinHeure: 6 };
  expect(estNuit("2030-01-15T03:00", t)).toBe(true);
  expect(estNuit("2030-01-15T14:00", t)).toBe(false);
});
