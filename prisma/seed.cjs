const { PrismaClient, Role, StatutReservation, StatutPaiement } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const CRENEAUX = [
  ["08:00", "10:00"],
  ["10:00", "12:00"],
  ["14:00", "16:00"],
  ["16:00", "18:00"],
  ["18:00", "20:00"],
];

function jourUtc(date) {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function atLocal(daysFromNow, hour, minute) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, minute, 0, 0);
  return date;
}

async function seedDemoReservations() {
  const existing = await prisma.reservation.count();
  if (existing > 0) return;

  const hash = await bcrypt.hash("client1234", 12);
  const clients = await Promise.all([
    prisma.user.upsert({
      where: { email: "sophie.martin@example.com" },
      update: {},
      create: {
        email: "sophie.martin@example.com",
        name: "Sophie Martin",
        telephone: "+33612345678",
        motDePasseHash: hash,
        role: Role.CLIENT,
      },
    }),
    prisma.user.upsert({
      where: { email: "luc.bernard@example.com" },
      update: {},
      create: {
        email: "luc.bernard@example.com",
        name: "Luc Bernard",
        telephone: "+33698765432",
        motDePasseHash: hash,
        role: Role.CLIENT,
      },
    }),
    prisma.user.upsert({
      where: { email: "emma.nguyen@example.com" },
      update: {},
      create: {
        email: "emma.nguyen@example.com",
        name: "Emma Nguyen",
        telephone: "+33644556677",
        motDePasseHash: hash,
        role: Role.CLIENT,
      },
    }),
  ]);

  const [sophie, luc, emma] = clients;
  const now = new Date();
  const todayHour = now.getHours() + 1;

  const demo = [];
  if (todayHour <= 22) {
    demo.push({
      userId: sophie.id,
      depart: "Place Vendôme",
      arrivee: "Gare de l'Est",
      dateHeure: atLocal(0, todayHour, 0),
      nombrePassagers: 1,
      typeCourse: "ville",
      zoneDepart: "paris",
      zoneArrivee: "paris",
      montantEstime: 3500,
      statut: StatutReservation.CONFIRMEE,
      paiement: { montant: 1050, statut: StatutPaiement.PAYE },
    });
  }

  demo.push(
    {
      userId: sophie.id,
      depart: "CDG Terminal 2E",
      arrivee: "16e — Avenue Foch",
      dateHeure: atLocal(1, 8, 0),
      nombrePassagers: 2,
      typeCourse: "aeroport",
      zoneDepart: "cdg",
      zoneArrivee: "paris",
      montantEstime: 6500,
      numeroVol: "AF1380",
      terminal: "2E",
      heureAtterrissage: "07:35",
      attenteApresVol: true,
      statut: StatutReservation.CONFIRMEE,
      paiement: { montant: 1950, statut: StatutPaiement.PAYE },
    },
    {
      userId: luc.id,
      depart: "Gare de Lyon",
      arrivee: "La Défense — CNIT",
      dateHeure: atLocal(1, 18, 0),
      nombrePassagers: 1,
      typeCourse: "ville",
      zoneDepart: "paris",
      zoneArrivee: "paris",
      montantEstime: 3500,
      statut: StatutReservation.EN_ATTENTE,
    },
    {
      userId: emma.id,
      depart: "Hôtel Plaza Athénée",
      arrivee: "Orly 4",
      dateHeure: atLocal(2, 5, 30),
      nombrePassagers: 3,
      typeCourse: "aeroport",
      zoneDepart: "paris",
      zoneArrivee: "orly",
      montantEstime: 5500,
      numeroVol: "U21632",
      statut: StatutReservation.CONFIRMEE,
      paiement: { montant: 1650, statut: StatutPaiement.ECHOUE },
    },
    {
      userId: sophie.id,
      depart: "Paris — Opéra",
      arrivee: "Mise à disposition",
      dateHeure: atLocal(4, 14, 0),
      nombrePassagers: 2,
      typeCourse: "disposition",
      zoneDepart: "paris",
      zoneArrivee: "paris",
      montantEstime: 21000,
      heuresDisposition: 3,
      siegeEnfant: true,
      statut: StatutReservation.CONFIRMEE,
      paiement: { montant: 6300, statut: StatutPaiement.PAYE },
    },
    {
      userId: luc.id,
      depart: "Beauvais T1",
      arrivee: "République",
      dateHeure: atLocal(6, 22, 30),
      nombrePassagers: 2,
      typeCourse: "aeroport",
      zoneDepart: "beauvais",
      zoneArrivee: "paris",
      montantEstime: 13800,
      numeroVol: "FR1234",
      pourAutrui: true,
      passagerNom: "Clara Rossi",
      passagerTelephone: "+33611223344",
      statut: StatutReservation.EN_ATTENTE,
    },
    {
      userId: emma.id,
      depart: "Neuilly — Pont de Neuilly",
      arrivee: "CDG Terminal 1",
      dateHeure: atLocal(-2, 10, 0),
      nombrePassagers: 1,
      typeCourse: "aeroport",
      zoneDepart: "banlieue",
      zoneArrivee: "cdg",
      montantEstime: 7500,
      statut: StatutReservation.TERMINEE,
      paiement: { montant: 2250, statut: StatutPaiement.PAYE },
    },
    {
      userId: sophie.id,
      depart: "Marais — Place des Vosges",
      arrivee: "Gare du Nord",
      dateHeure: atLocal(-12, 9, 0),
      nombrePassagers: 1,
      typeCourse: "ville",
      zoneDepart: "paris",
      zoneArrivee: "paris",
      montantEstime: 3500,
      statut: StatutReservation.TERMINEE,
      paiement: { montant: 1050, statut: StatutPaiement.PAYE },
    },
    {
      userId: luc.id,
      depart: "CDG Terminal 2F",
      arrivee: "Saint-Germain-des-Prés",
      dateHeure: atLocal(-40, 16, 0),
      nombrePassagers: 2,
      typeCourse: "aeroport",
      zoneDepart: "cdg",
      zoneArrivee: "paris",
      montantEstime: 6500,
      statut: StatutReservation.TERMINEE,
      paiement: { montant: 1950, statut: StatutPaiement.PAYE },
    },
    {
      userId: emma.id,
      depart: "Boulogne — Pont de Sèvres",
      arrivee: "Opéra",
      dateHeure: atLocal(-3, 19, 0),
      nombrePassagers: 2,
      typeCourse: "ville",
      zoneDepart: "banlieue",
      zoneArrivee: "paris",
      montantEstime: 4200,
      statut: StatutReservation.ANNULEE,
    },
  );

  for (const item of demo) {
    const { paiement, ...reservation } = item;
    const created = await prisma.reservation.create({ data: reservation });
    if (paiement) {
      await prisma.paiement.create({
        data: {
          reservationId: created.id,
          montant: paiement.montant,
          statut: paiement.statut,
        },
      });
    }
  }
}

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL ?? "admin@example.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? "changeme123";

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: Role.ADMIN, name: "Marty" },
    create: {
      email: adminEmail,
      name: "Marty",
      motDePasseHash: await bcrypt.hash(adminPassword, 12),
      role: Role.ADMIN,
      telephone: "+33600000000",
    },
  });

  // Fenêtre glissante d'ouverture des créneaux à partir d'aujourd'hui. Ce script doit être
  // relancé régulièrement (ex. via un cron) pour que des créneaux restent toujours disponibles
  // — sinon, une fois cette fenêtre écoulée, plus aucun créneau futur n'apparaît en réservation.
  const JOURS_OUVERTURE = 60;
  const start = new Date();
  for (let i = 1; i <= JOURS_OUVERTURE; i += 1) {
    const day = addDays(start, i);
    const weekday = day.getDay();
    if (weekday === 0) continue;
    const slots = weekday === 6 ? CRENEAUX.slice(0, 2) : CRENEAUX;
    for (const [heureDebut, heureFin] of slots) {
      await prisma.disponibilite.upsert({
        where: {
          date_heureDebut_heureFin: {
            date: jourUtc(day),
            heureDebut,
            heureFin,
          },
        },
        update: { estDisponible: true },
        create: {
          date: jourUtc(day),
          heureDebut,
          heureFin,
          estDisponible: true,
        },
      });
    }
  }

  if (process.env.SEED_DEMO === "true") {
    await seedDemoReservations();
  }

  console.log(`Seed OK — admin ${adminEmail}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
