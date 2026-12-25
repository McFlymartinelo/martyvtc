import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/webhooks/stripe/route";
import { envoyerRecuPaiement } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { creerClient, creerCourse } from "./outils";

const h = vi.hoisted(() => ({ entetes: new Headers() }));
vi.mock("next/headers", () => ({ headers: () => h.entetes }));

// clés factices : la signature est vérifiée localement, rien ne part chez Stripe
const SECRET = "whsec_factice";
let courseId: string;
beforeEach(async () => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_factice");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
  courseId = (await creerCourse((await creerClient()).id, { statut: "EN_ATTENTE" })).id;
  await prisma.paiement.create({ data: { reservationId: courseId, montant: 2000, stripeCheckoutId: "cs_1" } });
});

async function recevoir(type: string, object: object, secret = SECRET) {
  const payload = JSON.stringify({ id: "evt_1", object: "event", type, data: { object } });
  h.entetes = new Headers({ "stripe-signature": Stripe.webhooks.generateTestHeaderString({ payload, secret }) });
  return (await POST(new Request("http://test", { method: "POST", body: payload }))).status;
}
const payer = (secret?: string) =>
  recevoir("checkout.session.completed", { id: "cs_1", payment_intent: "pi_1", amount_total: 2000, metadata: { reservationId: courseId } }, secret);
const course = () => prisma.reservation.findUniqueOrThrow({ where: { id: courseId }, include: { paiements: true } });

describe("webhook Stripe", () => {
  it("rejette une signature fausse", async () => {
    expect(await payer("whsec_autre")).toBe(400);
    expect((await course()).statut).toBe("EN_ATTENTE");
  });

  it("confirme la course payée, sans doubler un événement reçu deux fois", async () => {
    expect([await payer(), await payer()]).toEqual([200, 200]);
    const c = await course();
    expect(c.statut).toBe("CONFIRMEE");
    expect(c.paiements).toMatchObject([{ statut: "PAYE", montant: 2000, stripePaymentIntentId: "pi_1" }]);
  });

  it("enregistre un paiement expiré puis un remboursement", async () => {
    await recevoir("checkout.session.expired", { id: "cs_1" });
    expect((await course()).paiements[0].statut).toBe("ECHOUE");
    await payer();
    await recevoir("charge.refunded", { id: "ch_1", payment_intent: "pi_1" });
    expect((await course()).paiements[0].statut).toBe("REMBOURSE");
  });

  it("garde le reste à rembourser après un remboursement partiel", async () => {
    await payer();
    const rembourser = (amount_refunded: number) =>
      recevoir("charge.refunded", { id: "ch_1", payment_intent: "pi_1", amount: 2000, amount_refunded, refunded: amount_refunded === 2000 });
    await rembourser(500);
    expect((await course()).paiements).toMatchObject([{ statut: "PAYE", montant: 1500 }]);
    await rembourser(2000);
    expect((await course()).paiements).toMatchObject([{ statut: "REMBOURSE", montant: 2000 }]);
    // événement partiel reçu en retard
    await rembourser(500);
    expect((await course()).paiements).toMatchObject([{ statut: "REMBOURSE", montant: 2000 }]);
  });

  it.each(["ANNULEE", "TERMINEE"] as const)("ne rouvre pas une course %s", async (statut) => {
    await prisma.reservation.update({ where: { id: courseId }, data: { statut } });
    await payer();
    // le paiement reste enregistré, pour pouvoir le rembourser
    expect(await course()).toMatchObject({ statut, paiements: [{ statut: "PAYE" }] });
  });

  it("prévient le client que le paiement d'une course annulée sera remboursé", async () => {
    await prisma.reservation.update({ where: { id: courseId }, data: { statut: "ANNULEE", acompteConserve: true } });
    await payer();
    expect(envoyerRecuPaiement).toHaveBeenLastCalledWith(expect.objectContaining({ annulee: true }));
    // argent reçu après la décision : l'alerte doit revenir
    expect((await course()).acompteConserve).toBe(false);
  });

  it("ne rétablit pas un paiement remboursé quand l'événement est renvoyé", async () => {
    await payer();
    await recevoir("charge.refunded", { id: "ch_1", payment_intent: "pi_1" });
    await payer();
    expect((await course()).paiements[0].statut).toBe("REMBOURSE");
  });
});
