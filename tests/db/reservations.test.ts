import { beforeEach, describe, expect, it } from "vitest";
import { DELETE, PATCH } from "@/app/api/reservations/[id]/route";
import { enregistrerElectrique, enregistrerTarifs, reinitialiserTarifs } from "@/app/admin/reglages/actions";
import { prisma } from "@/lib/prisma";
import { getDisponibilitesMois } from "@/lib/disponibilites";
import { REGLAGES_DEFAUT, chargerReglages, chargerTarifs } from "@/lib/reglages";
import { creerReservation } from "@/lib/reservations";
import { reservationSchema } from "@/lib/validations/reservation";
import type { Trajet } from "@/lib/vehicule-electrique";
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

describe("créneaux et van électrique", () => {
  const ouvrir = (heureDebut: string, heureFin: string) => prisma.disponibilite.create({ data: { date: new Date("2099-07-15T00:00:00Z"), heureDebut, heureFin } });
  const beauvais = (dateHeure: string) => ({ ...demande(dateHeure), typeCourse: "aeroport" as const, zoneArrivee: "beauvais" as const });
  const libres = async (trajet?: Trajet) =>
    (await getDisponibilitesMois(2099, 7, trajet)).filter((c) => c.estDisponible).map((c) => c.heureDebut);

  it("bloque le créneau suivant tant que le van n'est pas revenu", async () => {
    await ouvrir("10:00", "12:00");
    await ouvrir("14:00", "16:00");
    await creerReservation(userId, beauvais("2099-07-15T08:00")); // 85 min + 85 min de retour : 10 h 50
    expect(await libres()).toEqual(["14:00"]);
    await expect(creerReservation(userId, demande("2099-07-15T10:00"))).rejects.toMatchObject({ status: 409 });
    await expect(creerReservation(userId, demande("2099-07-15T14:00"))).resolves.toBeTruthy();
  });

  it("ne propose pas un trajet trop long juste avant une course", async () => {
    await ouvrir("10:00", "12:00");
    await creerReservation(userId, demande("2099-07-15T10:00"));
    expect(await libres()).toEqual(["08:00"]);
    expect(await libres({ typeCourse: "aeroport", zoneDepart: "paris", zoneArrivee: "beauvais" })).toEqual([]);
  });

  it("enregistre les réglages du van et refuse une valeur hors limites", async () => {
    const e = REGLAGES_DEFAUT.electrique;
    expect(await enregistrerElectrique({ ...e, batterieKwh: 115, prixDomicileCents: 15.89 })).toEqual({ ok: true });
    expect((await chargerReglages()).electrique).toMatchObject({ batterieKwh: 115, prixDomicileCents: 15.89 });
    expect((await enregistrerElectrique({ ...e, batterieKwh: 0 })).ok).toBe(false);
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
