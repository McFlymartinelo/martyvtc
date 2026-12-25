import { describe, expect, it } from "vitest";
import { rateLimit } from "@/lib/rate-limit";
import { reservationSchema } from "@/lib/validations/reservation";

const valide = {
  typeCourse: "ville",
  zoneDepart: "paris",
  zoneArrivee: "banlieue",
  depart: "Gare de Lyon",
  arrivee: "Vincennes",
  dateHeure: "2030-01-15T08:00",
  nombrePassagers: "2",
};
const erreurs = (v: object) => {
  const r = reservationSchema.safeParse({ ...valide, ...v });
  return r.success ? [] : r.error.issues.map((i) => i.path.join("."));
};

describe("formulaire de réservation", () => {
  it("accepte une demande valide et convertit les nombres", () => {
    expect(reservationSchema.parse(valide).nombrePassagers).toBe(2);
  });

  it.each([
    [{ zoneDepart: "lyon" }, ["zoneDepart"]],
    [{ dateHeure: "demain" }, ["dateHeure"]],
    [{ nombrePassagers: 0 }, ["nombrePassagers"]],
    [{ nombrePassagers: 7 }, ["nombrePassagers"]],
    [{ typeCourse: "aeroport" }, ["numeroVol"]],
    [{ pourAutrui: true }, ["passagerNom", "passagerTelephone"]],
  ])("refuse %j", (v, attendu) => expect(erreurs(v)).toEqual(attendu));
});

it("bloque au-delà de la limite, par clé", () => {
  expect([1, 2, 3].map(() => rateLimit("a", 2, 60_000).ok)).toEqual([true, true, false]);
  expect(rateLimit("b", 2, 60_000).ok).toBe(true);
});
