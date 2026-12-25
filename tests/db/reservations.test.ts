import { beforeEach, describe, expect, it } from "vitest";
import { DELETE, PATCH } from "@/app/api/reservations/[id]/route";
import { enregistrerTarifs, reinitialiserTarifs } from "@/app/admin/reglages/actions";
import { prisma } from "@/lib/prisma";
import { REGLAGES_DEFAUT, chargerReglages, chargerTarifs } from "@/lib/reglages";
import { creerReservation } from "@/lib/reservations";
import { reservationSchema } from "@/lib/validations/reservation";
import { connecter, creerClient, creerCourse } from "./outils";

const demande = (dateHeure = "2099-07-15T08:00") =>
  reservationSchema.parse({
    typeCourse: "ville",
    zoneDepart: "paris",
    zoneArrivee: "cdg",
    depart: "Gare de Lyon",
    arrivee: "Roissy CDG",
    dateHeure,
    nombrePassagers: 1,
  });

let userId: string;
beforeEach(async () => {
  userId = (await creerClient()).id;
  await prisma.disponibilite.create({ data: { date: new Date("2099-07-15T00:00:00Z"), heureDebut: "08:00", heureFin: "09:00" } });
});

describe("réservation en ligne", () => {
  it("enregistre l'heure de Paris et le prix calculé par le serveur", async () => {
    const tarifs = REGLAGES_DEFAUT.tarifs;
    expect(await creerReservation(userId, demande())).toMatchObject({
      statut: "EN_ATTENTE",
      montantEstime: tarifs.grille["cdg-paris"],
      dateHeure: new Date("2099-07-15T06:00:00Z"),
    });
  });

  it("refuse le passé et les créneaux fermés", async () => {
    await expect(creerReservation(userId, demande("2020-01-15T08:00"))).rejects.toThrow("passé");
    await expect(creerReservation(userId, demande("2099-07-15T10:00"))).rejects.toMatchObject({ status: 409 });
  });

  it("ne donne un créneau qu'à une seule de deux demandes simultanées", async () => {
    const autre = await creerClient();
    const res = await Promise.allSettled([creerReservation(userId, demande()), creerReservation(autre.id, demande())]);
    expect(res.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(res.find((r) => r.status === "rejected")).toMatchObject({ reason: { status: 409 } });
  });

  it("libère le créneau d'une réservation annulée", async () => {
    const r = await creerReservation(userId, demande());
    await prisma.reservation.update({ where: { id: r.id }, data: { statut: "ANNULEE" } });
    await expect(creerReservation(userId, demande())).resolves.toBeTruthy();
  });
});

describe("annulation par le client", () => {
  const annuler = async (id: string) => (await DELETE(new Request("http://test"), { params: { id } })).status;
  const dans = (heures: number) => new Date(Date.now() + heures * 36e5);

  it("est réservée au client de la course, jusqu'à 4 h avant", async () => {
    const loin = await creerCourse(userId, { statut: "CONFIRMEE", dateHeure: dans(5) });
    const proche = await creerCourse(userId, { statut: "CONFIRMEE", dateHeure: dans(3) });
    await connecter(null);
    expect(await annuler(loin.id)).toBe(401);
    await connecter("CLIENT", "quelqu-un-d-autre");
    expect(await annuler(loin.id)).toBe(403);
    await connecter("CLIENT", userId);
    expect(await annuler(proche.id)).toBe(409);
    expect(await annuler(loin.id)).toBe(200);
    expect(await annuler(loin.id)).toBe(409);
  });

  it("ne permet pas à un client de changer un statut", async () => {
    const c = await creerCourse(userId, { statut: "EN_ATTENTE" });
    await connecter("CLIENT", userId);
    const req = new Request("http://test", { method: "PATCH", body: JSON.stringify({ statut: "CONFIRMEE" }) });
    expect((await PATCH(req, { params: { id: c.id } })).status).toBe(401);
  });
});

describe("réglages", () => {
  const defaut = REGLAGES_DEFAUT.tarifs;

  it("applique un nouveau tarif aux réservations, puis revient au tarif d'origine", async () => {
    expect(await enregistrerTarifs({ ...defaut, grille: { ...defaut.grille, "cdg-paris": 9900 } })).toEqual({ ok: true });
    expect((await creerReservation(userId, demande())).montantEstime).toBe(9900);
    await reinitialiserTarifs();
    expect(await chargerTarifs()).toEqual(defaut);
  });

  it("refuse une valeur hors limites ou un client", async () => {
    expect((await enregistrerTarifs({ ...defaut, supplementNuitPourcent: 150 })).ok).toBe(false);
    expect((await enregistrerTarifs({ ...defaut, grille: {} })).ok).toBe(false);
    await connecter("CLIENT");
    await expect(enregistrerTarifs(defaut)).rejects.toThrow("Non autorisé");
    expect(await prisma.reglage.count()).toBe(0);
  });

  it("ignore une valeur corrompue en base", async () => {
    await prisma.reglage.create({ data: { cle: "tarifs", valeur: { prixKmCents: "gratuit" } } });
    expect(await chargerReglages()).toEqual(REGLAGES_DEFAUT);
  });
});
