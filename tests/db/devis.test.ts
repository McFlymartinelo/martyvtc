import { beforeEach, describe, expect, it, vi } from "vitest";
import { repondreDevis } from "@/app/devis/[jeton]/actions";
import { convertirEnCourse, enregistrerDevis, envoyerDevis, supprimerDevis, type DevisInput } from "@/app/admin/devis/actions";
import { prisma } from "@/lib/prisma";
import { connecter, creerClient } from "./outils";

vi.mock("next/headers", () => ({ headers: () => new Headers({ "x-forwarded-for": crypto.randomUUID() }) }));

let clientId: string;
beforeEach(async () => {
  clientId = (await creerClient()).id;
});

const saisie = (v: Partial<DevisInput> = {}): DevisInput => ({
  clientId,
  objet: "Séminaire",
  dateHeure: "2099-07-15T08:00",
  typeCourse: "ville",
  depart: "Gare de Lyon",
  arrivee: "Versailles",
  nombrePassagers: 2,
  siegeEnfant: false,
  lignes: [{ libelle: "Course", quantite: 2, prixUnitaireCents: 6500 }],
  validiteJours: 15,
  message: null,
  ...v,
});
async function nouveau(v?: Partial<DevisInput>) {
  const r = await enregistrerDevis(null, saisie(v));
  if (!r.ok || !r.id) throw new Error(JSON.stringify(r));
  return prisma.devis.findUniqueOrThrow({ where: { id: r.id } });
}

describe("devis", () => {
  it("refuse toute personne non administratrice", async () => {
    await connecter("CLIENT");
    await expect(enregistrerDevis(null, saisie())).rejects.toThrow("Non autorisé");
  });

  it("numérote sans doublon des créations simultanées", async () => {
    await Promise.all([1, 2, 3].map(() => nouveau()));
    const rows = await prisma.devis.findMany({ orderBy: { sequence: "asc" } });
    expect(rows.map((d) => d.sequence)).toEqual([1, 2, 3]);
    expect(new Set(rows.map((d) => d.jeton)).size).toBe(3);
  });

  it("va du brouillon à la course, une seule fois", async () => {
    const d = await nouveau();
    expect((await repondreDevis(d.jeton, true)).ok).toBe(false); // pas encore envoyé
    expect((await envoyerDevis(d.id, false)).ok).toBe(true);
    expect((await convertirEnCourse(d.id)).ok).toBe(false); // pas encore accepté

    await connecter(null); // le client répond sans compte
    expect(await repondreDevis(d.jeton, true)).toEqual({ ok: true });
    expect((await repondreDevis(d.jeton, false)).ok).toBe(false);

    await connecter("ADMIN");
    const r = await convertirEnCourse(d.id);
    expect(await convertirEnCourse(d.id)).toEqual(r);
    const courses = await prisma.reservation.findMany();
    expect(courses).toHaveLength(1);
    expect(courses[0]).toMatchObject({ montantEstime: 13000, statut: "CONFIRMEE", userId: clientId, dateHeure: new Date("2099-07-15T06:00:00Z") });
  });

  it("refuse une réponse après expiration", async () => {
    const d = await nouveau();
    await prisma.devis.update({ where: { id: d.id }, data: { statut: "ENVOYE", envoyeLe: new Date(Date.now() - 16 * 864e5) } });
    expect(await repondreDevis(d.jeton, true)).toMatchObject({ ok: false, error: expect.stringContaining("expiré") });
  });

  it("ne modifie plus un devis accepté et ne supprime que les brouillons", async () => {
    const d = await nouveau();
    await prisma.devis.update({ where: { id: d.id }, data: { statut: "ACCEPTE" } });
    expect((await enregistrerDevis(d.id, saisie())).ok).toBe(false);
    expect((await supprimerDevis(d.id)).ok).toBe(false);
    expect((await supprimerDevis((await nouveau()).id)).ok).toBe(true);
  });
});
