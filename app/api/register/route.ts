import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { envoyerBienvenue } from "@/lib/email";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { inscriptionSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  const limit = rateLimit(`register:${clientIp(request)}`, 5, 60 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez plus tard." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = inscriptionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const existant = await prisma.user.findUnique({ where: { email } });
  if (existant) {
    return NextResponse.json({ error: "Un compte existe déjà avec cet e-mail." }, { status: 409 });
  }

  let user;
  try {
    user = await prisma.user.create({
      data: {
        email,
        name: parsed.data.nom,
        telephone: parsed.data.telephone || null,
        motDePasseHash: await bcrypt.hash(parsed.data.motDePasse, 12),
        role: "CLIENT",
      },
      select: { id: true, email: true, name: true },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "Un compte existe déjà avec cet e-mail." }, { status: 409 });
    }
    throw error;
  }

  if (user.email) envoyerBienvenue({ to: user.email, nom: user.name ?? "client" }).catch((error) => {
    console.error("[register] e-mail de bienvenue non envoyé", error);
  });

  return NextResponse.json({ user }, { status: 201 });
}
