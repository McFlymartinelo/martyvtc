import { describe, expect, it } from "vitest";
import { addCalendarMonths, heureMinuteParis, jourParisUtc, parseDateHeureParis, startOfParisDay, startOfParisMonth, ymdInZone } from "@/lib/dates";

const iso = (d: Date) => d.toISOString();

describe("heures de Paris", () => {
  it.each([
    ["2030-01-15T08:00", "2030-01-15T07:00:00.000Z"], // hiver
    ["2030-07-15T08:00", "2030-07-15T06:00:00.000Z"], // été
    ["2030-03-31T08:00", "2030-03-31T06:00:00.000Z"], // jour du passage à l'heure d'été
    ["2030-10-27T08:00", "2030-10-27T07:00:00.000Z"], // jour du passage à l'heure d'hiver
    ["2030-07-15T08:00:00+02:00", "2030-07-15T06:00:00.000Z"],
    ["2030-07-15T08:00:00Z", "2030-07-15T08:00:00.000Z"],
  ])("lit %s", (saisie, attendu) => expect(iso(parseDateHeureParis(saisie))).toBe(attendu));

  it("rend l'heure saisie telle quelle", () => {
    expect(heureMinuteParis(parseDateHeureParis("2030-07-15T00:30"))).toBe("00:30");
  });

  it("range une course de nuit au bon jour, y compris au 1er janvier", () => {
    const reveillon = new Date("2030-12-31T23:30:00Z");
    expect(ymdInZone(reveillon)).toBe("2031-01-01");
    expect(iso(jourParisUtc(reveillon))).toBe("2031-01-01T00:00:00.000Z");
  });

  it("calcule les débuts de jour et de mois", () => {
    expect(iso(startOfParisDay(new Date("2030-07-15T22:30:00Z")))).toBe("2030-07-15T22:00:00.000Z");
    expect(iso(startOfParisMonth(new Date("2030-07-15T12:00:00Z")))).toBe("2030-06-30T22:00:00.000Z");
    expect(iso(addCalendarMonths(new Date("2030-01-31T12:00:00Z"), 1))).toBe("2030-01-31T23:00:00.000Z");
    expect(iso(addCalendarMonths(new Date("2030-01-15T12:00:00Z"), -1))).toBe("2029-11-30T23:00:00.000Z");
  });
});
