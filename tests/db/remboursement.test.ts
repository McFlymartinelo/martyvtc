import { beforeEach, describe, expect, it } from "vitest";
import { changerStatut, reglerAnnulation } from "@/app/admin/courses/actions";
import { getBureauDashboard } from "@/lib/admin-dashboard";
import { prisma } from "@/lib/prisma";
import { connecter, creerClient, creerCourse } from "./outils";

let id: string;
beforeEach(async () => {
  // course ancienne : l'alerte ne doit pas disparaître avec le temps
  const c = await creerCourse((await creerClient()).id, { statut: "ANNULEE", dateHeure: new Date("2020-01-15T08:00:00Z") });
  id = c.id;
  await prisma.paiement.create({ data: { reservationId: id, montant: 2050, statut: "PAYE" } });
});

const alertes = async () => (await getBureauDashboard()).aTraiter.filter((a) => a.texte.startsWith("À rembourser"));
const paiement = () => prisma.paiement.findFirstOrThrow({ where: { reservationId: id } });

describe("paiement reçu pour une course annulée", () => {
  it("s'affiche en rouge dans « À traiter », avec le montant", async () => {
    expect(await alertes()).toMatchObject([{ ton: "rouge", courseId: id, texte: expect.stringContaining("20,50 €") }]);
  });

  it("ne concerne ni les courses actives ni les paiements non aboutis", async () => {
    await prisma.paiement.updateMany({ data: { statut: "ECHOUE" } });
    const active = await creerCourse((await creerClient()).id, { statut: "CONFIRMEE" });
    await prisma.paiement.create({ data: { reservationId: active.id, montant: 2000, statut: "PAYE" } });
    expect(await alertes()).toEqual([]);
  });

  it("disparaît une fois marqué remboursé", async () => {
    expect((await reglerAnnulation(id, "rembourse")).ok).toBe(true);
    expect((await paiement()).statut).toBe("REMBOURSE");
    expect(await alertes()).toEqual([]);
    expect((await reglerAnnulation(id, "rembourse")).ok).toBe(false);
  });

  it("disparaît si l'acompte est conservé, et revient après une nouvelle annulation", async () => {
    expect((await reglerAnnulation(id, "conserve")).ok).toBe(true);
    expect((await paiement()).statut).toBe("PAYE");
    expect(await alertes()).toEqual([]);
    expect((await reglerAnnulation(id, "rembourse")).ok).toBe(false);
    await changerStatut(id, "CONFIRMEE");
    await changerStatut(id, "ANNULEE");
    expect(await alertes()).toHaveLength(1);
  });

  it("refuse une course active et toute personne non administratrice", async () => {
    const active = await creerCourse((await creerClient()).id, { statut: "CONFIRMEE" });
    await prisma.paiement.create({ data: { reservationId: active.id, montant: 2000, statut: "PAYE" } });
    expect((await reglerAnnulation(active.id, "rembourse")).ok).toBe(false);
    await connecter("CLIENT");
    await expect(reglerAnnulation(id, "rembourse")).rejects.toThrow("Non autorisé");
    expect((await paiement()).statut).toBe("PAYE");
  });
});
