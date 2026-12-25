import { describe, expect, it, vi } from "vitest";
import { encaisserSolde } from "@/app/admin/courses/actions";
import { creerAvoir, encaisserFacture, facturerCourses } from "@/app/admin/factures/actions";
import { chargerUneFacture } from "@/lib/factures";
import { prisma } from "@/lib/prisma";
import { connecter, creerClient, creerCourse } from "./outils";

const facturer = (...courseIds: string[]) => facturerCourses({ courseIds, clientNom: "Client Test", delaiJours: 30 });
const idDe = (r: { ok: boolean; id?: string }) => {
  if (!r.ok || !r.id) throw new Error(JSON.stringify(r));
  return r.id;
};
const sequences = async (type: "FACTURE" | "AVOIR") =>
  (await prisma.facture.findMany({ where: { type }, orderBy: { sequence: "asc" } })).map((f) => f.sequence);

describe("émission", () => {
  it("refuse toute personne non administratrice", async () => {
    const course = await creerCourse((await creerClient()).id);
    for (const role of ["CLIENT", null] as const) {
      await connecter(role);
      await expect(facturer(course.id)).rejects.toThrow("Non autorisé");
    }
    expect(await prisma.facture.count()).toBe(0);
  });

  it("regroupe les courses d'un client et les rattache", async () => {
    const { id: userId } = await creerClient();
    const a = await creerCourse(userId);
    const b = await creerCourse(userId, { montantEstime: 4200 });
    const f = await chargerUneFacture(idDe(await facturer(a.id, b.id)));
    expect(f).toMatchObject({ totalCents: 10700, reste: 10700, etat: "A_PAYER" });
    expect(f?.reference).toMatch(/^F-\d{4}-0001$/);
    expect(f?.courses).toHaveLength(2);
  });

  it("refuse les courses non terminées, sans prix, déjà facturées ou de clients différents", async () => {
    const { id: userId } = await creerClient();
    const ok = await creerCourse(userId);
    const autre = await creerCourse((await creerClient()).id);
    const confirmee = await creerCourse(userId, { statut: "CONFIRMEE" });
    const sansPrix = await creerCourse(userId, { montantEstime: null });
    expect((await facturer(ok.id, autre.id)).ok).toBe(false);
    expect((await facturer(confirmee.id)).ok).toBe(false);
    expect((await facturer(sansPrix.id)).ok).toBe(false);
    expect((await facturer(ok.id)).ok).toBe(true);
    expect((await facturer(ok.id)).ok).toBe(false);
    expect(await sequences("FACTURE")).toEqual([1]);
  });

  it("numérote sans trou ni doublon quand plusieurs factures partent ensemble", async () => {
    const { id: userId } = await creerClient();
    const courses = await Promise.all([1, 2, 3, 4].map(() => creerCourse(userId)));
    const res = await Promise.all(courses.map((c) => facturer(c.id)));
    expect(res.every((r) => r.ok)).toBe(true);
    expect(await sequences("FACTURE")).toEqual([1, 2, 3, 4]);
  });

  it("ne facture qu'une fois une course envoyée deux fois en même temps", async () => {
    const course = await creerCourse((await creerClient()).id);
    const res = await Promise.all([facturer(course.id), facturer(course.id)]);
    expect(res.filter((r) => r.ok)).toHaveLength(1);
    expect(await sequences("FACTURE")).toEqual([1]);
  });
});

describe("encaissement", () => {
  it("n'encaisse que le solde après un acompte", async () => {
    const course = await creerCourse((await creerClient()).id);
    await prisma.paiement.create({ data: { reservationId: course.id, montant: 2000, statut: "PAYE" } });
    const id = idDe(await facturer(course.id));
    expect(await chargerUneFacture(id)).toMatchObject({ etat: "PARTIELLE", reste: 4500 });
    expect((await encaisserFacture(id, "virement")).ok).toBe(true);
    expect(await chargerUneFacture(id)).toMatchObject({ etat: "PAYEE", reste: 0 });
    expect((await encaisserFacture(id, "virement")).ok).toBe(false);
  });

  it("n'encaisse qu'une fois sur un double clic", async () => {
    const course = await creerCourse((await creerClient()).id);
    const id = idDe(await facturer(course.id));
    await Promise.all([encaisserFacture(id, "carte"), encaisserFacture(id, "carte")]);
    expect((await prisma.paiement.aggregate({ _sum: { montant: true } }))._sum.montant).toBe(6500);
  });
});

describe("encaissement depuis la course", () => {
  it("n'encaisse qu'une fois, même en même temps que la facture", async () => {
    const course = await creerCourse((await creerClient()).id);
    const id = idDe(await facturer(course.id));
    const res = await Promise.all([encaisserSolde(course.id, "carte"), encaisserSolde(course.id, "carte"), encaisserFacture(id, "carte")]);
    expect(res.filter((r) => r.ok)).toHaveLength(1);
    expect((await prisma.paiement.aggregate({ _sum: { montant: true } }))._sum.montant).toBe(6500);
  });
});

describe("avoir", () => {
  it("annule la facture en négatif et libère les courses", async () => {
    const course = await creerCourse((await creerClient()).id);
    const id = idDe(await facturer(course.id));
    const avoir = await chargerUneFacture(idDe(await creerAvoir(id, "Erreur de nom")));
    expect(avoir).toMatchObject({ type: "AVOIR", totalCents: -6500, origine: { id } });
    expect(avoir?.reference).toMatch(/^AV-\d{4}-0001$/);
    expect(await chargerUneFacture(id)).toMatchObject({ etat: "ANNULEE", reste: 0 });
    expect((await encaisserFacture(id, "carte")).ok).toBe(false);
    expect((await facturer(course.id)).ok).toBe(true);
    expect(await sequences("FACTURE")).toEqual([1, 2]);
  });

  it("n'en crée qu'un par facture, même en double clic", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const course = await creerCourse((await creerClient()).id);
    const id = idDe(await facturer(course.id));
    const res = await Promise.all([creerAvoir(id, "Erreur"), creerAvoir(id, "Erreur")]);
    expect(res.filter((r) => r.ok)).toHaveLength(1);
    expect((await creerAvoir(id, "Encore")).ok).toBe(false);
    expect(await sequences("AVOIR")).toEqual([1]);
  });
});
