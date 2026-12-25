import { describe, expect, it } from "vitest";
import {
  ELECTRIQUE_DEFAUT,
  autonomieKm,
  dureeTrajet,
  energieCourse,
  minutesRecharge,
  planifier,
  tientDansLePlanning,
} from "@/lib/vehicule-electrique";

// valeurs rondes et figées : 100 kWh, 25 kWh/100 km, 100 kW
const E = {
  ...ELECTRIQUE_DEFAUT,
  batterieKwh: 100,
  consoKwh100: 25,
  surconsoHiverPourcent: 20,
  puissanceKw: 100,
  rechargeFixeMinutes: 10,
  seuilRechargePourcent: 50,
  cibleRechargePourcent: 80,
  reservePourcent: 10,
  prixDomicileCents: 20,
  prixBorneCents: 60,
  partBornePourcent: 50,
  retourCourtPourcent: 50,
  retourLongPourcent: 100,
};
const ETE = new Date("2030-06-12T10:00:00Z");
const HIVER = new Date("2030-01-15T10:00:00Z");
const course = (id: string, heureUtc: string, kilometres: number, dureeMinutes = 60, plus = {}) => ({
  id,
  dateHeure: `2030-06-12T${heureUtc}:00Z`,
  typeCourse: "aeroport",
  kilometres,
  dureeMinutes,
  ...plus,
});
const minutes = (a: number, b: number) => (b - a) / 60000;

describe("énergie", () => {
  it("compte le retour à vide, les pertes de recharge et l'hiver", () => {
    // 40 km + 40 à vide = 80 km → 20 kWh, 22 kWh payés à 40 c
    expect(energieCourse(course("a", "10:00", 40), ETE, E)).toMatchObject({ km: 40, kmVide: 40, kwh: 20, coutCents: 880, coutHtCents: 733 });
    expect(energieCourse(course("a", "10:00", 40), HIVER, E).kwh).toBeCloseTo(24);
    expect(energieCourse(course("a", "10:00", 20), ETE, E).kmVide).toBe(10);
    expect([autonomieKm(E, ETE), autonomieKm(E, HIVER)]).toEqual([400, 333]);
  });

  it("ne compte pas de retour à vide pour un aller-retour ou une mise à disposition", () => {
    expect(energieCourse(course("a", "10:00", 80, 60, { commentaire: "Aller-retour" }), ETE, E).kmVide).toBe(0);
    expect(energieCourse({ typeCourse: "disposition", heuresDisposition: 4 }, ETE, E)).toMatchObject({ km: 80, kmVide: 0 });
  });

  it("estime la durée d'après les zones si elle manque", () => {
    expect(dureeTrajet({ typeCourse: "aeroport", zoneDepart: "paris", zoneArrivee: "beauvais" })).toBe(85);
    expect(dureeTrajet({ typeCourse: "aeroport" })).toBe(60);
  });

  it("calcule le temps à la borne", () => {
    expect(minutesRecharge(30, E)).toBe(28);
    expect(minutesRecharge(0, E)).toBe(0);
  });
});

describe("planning", () => {
  it("recharge après la course qui passe sous le seuil", () => {
    const [a, b] = planifier([course("a", "06:00", 60), course("b", "10:00", 60)], E);
    expect(a).toMatchObject({ batterieApres: 70, rechargeMinutes: 0 });
    // 40 % → 80 % : 40 kWh à 100 kW, plus 10 min
    expect(b).toMatchObject({ batterieApres: 40, batteriePrete: 80, rechargeMinutes: 34, conflit: null });
    expect(minutes(b.debut, b.finOccupation)).toBe(60 + 60 + 34);
  });

  it("recharge après chaque course si le seuil vaut le niveau visé", () => {
    const [a] = planifier([course("a", "06:00", 60)], { ...E, seuilRechargePourcent: 80 });
    expect(a.rechargeMinutes).toBe(16);
  });

  it("recharge avant une course que la batterie ne permettrait pas", () => {
    const [a, b] = planifier([course("a", "05:00", 80), course("b", "12:00", 110)], E);
    expect(a).toMatchObject({ batterieApres: 60, batteriePrete: 80 });
    expect(b).toMatchObject({ batterieApres: 25, enRouteMinutes: 0 });
  });

  it("prévoit une recharge en route au-delà de l'autonomie, et repart plein le lendemain", () => {
    const [a, b] = planifier([course("a", "05:00", 200, 150), { ...course("b", "05:00", 20), dateHeure: "2030-06-13T05:00:00Z" }], E);
    expect(a).toMatchObject({ enRouteMinutes: 16, batterieApres: 10 });
    expect(b.batterieApres).toBeGreaterThan(90);
  });

  it("signale la course qui commence avant que le van soit prêt", () => {
    const [, b] = planifier([course("a", "08:00", 40), course("b", "09:30", 10)], E);
    expect(b.conflit).toEqual({ avec: "a", minutes: 30 });
  });

  it("accepte une demande seulement si elle tient avant et après", () => {
    const prises = [course("a", "08:00", 40)];
    const demande = (h: string, dureeMinutes = 30) => ({ typeCourse: "ville", kilometres: 10, dureeMinutes, dateHeure: new Date(`2030-06-12T${h}:00Z`) });
    expect(tientDansLePlanning(demande("08:00"), prises, E)).toBe(false);
    expect(tientDansLePlanning(demande("09:30"), prises, E)).toBe(false);
    expect(tientDansLePlanning(demande("10:00"), prises, E)).toBe(true);
    expect(tientDansLePlanning(demande("07:00"), prises, E)).toBe(true);
    expect(tientDansLePlanning(demande("07:00", 60), prises, E)).toBe(false);
  });
});
