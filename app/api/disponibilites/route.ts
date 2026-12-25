import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { jourUtc } from "@/lib/dates";
import { getDisponibilitesMois } from "@/lib/disponibilites";
import { disponibiliteJourSchema, disponibiliteSchema, trajetSchema } from "@/lib/validations/disponibilite";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const now = new Date();
  const annee = Number(searchParams.get("annee") ?? now.getFullYear());
  const mois = Number(searchParams.get("mois") ?? now.getMonth() + 1);

  if (!annee || !mois || mois < 1 || mois > 12) {
    return NextResponse.json({ error: "Mois invalide." }, { status: 400 });
  }

  // trajet envisagé : une course longue ne tient pas dans tous les créneaux
  const trajet = trajetSchema.safeParse(Object.fromEntries(Array.from(searchParams)));

  try {
    const creneaux = await getDisponibilitesMois(annee, mois, trajet.success ? trajet.data : undefined);
    return NextResponse.json({ creneaux });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ creneaux: [], offline: true });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);

  // Mode « journée » : ouvre/ferme un ensemble de créneaux d'un coup.
  const jour = disponibiliteJourSchema.safeParse(body);
  if (jour.success) {
    const date = jourUtc(jour.data.date);

    if (jour.data.creneaux && jour.data.creneaux.length > 0) {
      await prisma.$transaction(
        jour.data.creneaux.map((creneau) =>
          prisma.disponibilite.upsert({
            where: {
              date_heureDebut_heureFin: {
                date,
                heureDebut: creneau.heureDebut,
                heureFin: creneau.heureFin,
              },
            },
            create: {
              date,
              heureDebut: creneau.heureDebut,
              heureFin: creneau.heureFin,
              estDisponible: jour.data.ouvert,
            },
            update: { estDisponible: jour.data.ouvert },
          }),
        ),
      );
    } else {
      await prisma.disponibilite.updateMany({
        where: { date },
        data: { estDisponible: jour.data.ouvert },
      });
    }

    return NextResponse.json({ ok: true });
  }

  const parsed = disponibiliteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 },
    );
  }

  const creneau = await prisma.disponibilite.upsert({
    where: {
      date_heureDebut_heureFin: {
        date: jourUtc(parsed.data.date),
        heureDebut: parsed.data.heureDebut,
        heureFin: parsed.data.heureFin,
      },
    },
    create: {
      date: jourUtc(parsed.data.date),
      heureDebut: parsed.data.heureDebut,
      heureFin: parsed.data.heureFin,
      estDisponible: parsed.data.estDisponible,
    },
    update: { estDisponible: parsed.data.estDisponible },
  });

  return NextResponse.json({ creneau }, { status: 201 });
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Identifiant manquant." }, { status: 400 });
  }

  await prisma.disponibilite.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
