import { describe, expect, it } from "vitest";
import { resteDu } from "@/lib/admin-courses-shared";
import { etatDocument, prochaineRevision, tvaDe } from "@/lib/depenses-shared";
import { expirationDevis, referenceDevis, statutAffiche, totalLignes } from "@/lib/devis-shared";
import { etatFacture, htFacture, referenceFacture, totalLignesFacture } from "@/lib/factures-shared";
import { ENTREPRISE_DEFAUT, mentionsManquantes } from "@/lib/reglages-shared";

describe("factures", () => {
  it("numérote factures et avoirs dans des séries distinctes", () => {
    expect(referenceFacture("FACTURE", 2030, 7)).toBe("F-2030-0007");
    expect(referenceFacture("AVOIR", 2030, 12)).toBe("AV-2030-0012");
  });

  it("additionne les lignes et retrouve le HT", () => {
    expect(totalLignesFacture([{ libelle: "a", quantite: 1.5, prixUnitaireCents: 3333 }, { libelle: "b", quantite: 1, prixUnitaireCents: 6500 }])).toBe(11500);
    expect(htFacture(11000, 10)).toBe(10000);
  });

  describe("état", () => {
    const f = { type: "FACTURE", totalCents: 6500, echeance: "2030-01-10T12:00:00Z", annulee: false } as const;
    const avant = new Date("2030-01-05T12:00:00Z");
    const apres = new Date("2030-01-12T12:00:00Z");
    it.each([
      ["à payer", f, 0, avant, "A_PAYER"],
      ["acompte versé", f, 2000, avant, "PARTIELLE"],
      ["en retard", f, 2000, apres, "EN_RETARD"],
      ["payée, même tard", f, 6500, apres, "PAYEE"],
      ["annulée par avoir", { ...f, annulee: true }, 0, apres, "ANNULEE"],
      ["avoir", { ...f, type: "AVOIR" as const }, 0, apres, "AVOIR"],
    ] as const)("%s", (_, facture, paye, now, attendu) => expect(etatFacture(facture, paye, now)).toBe(attendu));

    it("laisse passer le jour de l'échéance", () => {
      expect(etatFacture(f, 0, new Date("2030-01-10T20:00:00Z"))).toBe("A_PAYER");
    });
  });

  it("signale les mentions obligatoires manquantes", () => {
    const vide = { ...ENTREPRISE_DEFAUT, nom: "Marty", siret: "[À COMPLÉTER]", adresse: " ", tvaIntracommunautaire: "FR00" };
    expect(mentionsManquantes(vide)).toEqual(["SIRET", "adresse"]);
  });
});

describe("devis", () => {
  it("numérote et additionne, remise comprise", () => {
    expect(referenceDevis(2030, 4)).toBe("D-2030-004");
    expect(totalLignes([{ libelle: "Course", quantite: 2, prixUnitaireCents: 6500 }, { libelle: "Remise", quantite: 1, prixUnitaireCents: -1000 }])).toBe(12000);
  });

  it("n'expire qu'une fois envoyé et la validité passée", () => {
    const expireLe = expirationDevis({ envoyeLe: "2030-01-10T10:00:00Z", createdAt: "2030-01-01T10:00:00Z", validiteJours: 15 }).toISOString();
    expect(expireLe).toBe("2030-01-25T10:00:00.000Z");
    const tard = new Date("2030-02-01T00:00:00Z");
    expect(statutAffiche({ statut: "ENVOYE", expireLe }, new Date("2030-01-20T00:00:00Z"))).toBe("ENVOYE");
    expect(statutAffiche({ statut: "ENVOYE", expireLe }, tard)).toBe("EXPIRE");
    expect(statutAffiche({ statut: "ACCEPTE", expireLe }, tard)).toBe("ACCEPTE");
  });
});

describe("courses, dépenses et véhicule", () => {
  it("calcule le reste dû sans jamais descendre sous zéro", () => {
    expect(resteDu({ statut: "TERMINEE", montant: 6500, paye: 2000 })).toBe(4500);
    expect(resteDu({ statut: "TERMINEE", montant: 6500, paye: 7000 })).toBe(0);
    expect(resteDu({ statut: "ANNULEE", montant: 6500, paye: 0 })).toBe(0);
  });

  it("extrait la TVA d'un montant TTC", () => {
    expect([tvaDe(12000, 20), tvaDe(1055, 5.5), tvaDe(5000, 0)]).toEqual([2000, 55, 0]);
  });

  it("alerte avant l'expiration d'un document", () => {
    const now = new Date("2030-01-01T00:00:00Z");
    const label = (d: string | null) => etatDocument(d, now).label;
    expect([label("2029-12-01"), label("2030-01-31"), label("2030-02-15"), label("2030-06-01"), label(null)]).toEqual([
      "Expiré",
      "À renouveler",
      "Bientôt",
      "À jour",
      "Sans échéance",
    ]);
  });

  it("estime la date de révision au rythme actuel", () => {
    const r = prochaineRevision({ kmActuel: 90000, kmProchaineRevision: 91000, rythmeKmJour: 100 }, new Date("2030-01-01T00:00:00Z"));
    expect(r).toEqual({ reste: 1000, date: new Date("2030-01-11T00:00:00Z") });
  });
});
