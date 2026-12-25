import { vi } from "vitest";
import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/** Simule la personne connectée (null : visiteur). */
export async function connecter(role: "ADMIN" | "CLIENT" | null, id = "session") {
  const session = role ? { user: { id, role }, expires: "2099-01-01T00:00:00.000Z" } : null;
  (vi.mocked(auth) as unknown as { mockResolvedValue(v: unknown): void }).mockResolvedValue(session);
}

let n = 0;
export function creerClient(data: Partial<Prisma.UserCreateInput> = {}) {
  n += 1;
  return prisma.user.create({ data: { name: `Client ${n}`, email: `client${n}@exemple.test`, ...data } });
}

export function creerCourse(userId: string, data: Partial<Prisma.ReservationUncheckedCreateInput> = {}) {
  return prisma.reservation.create({
    data: {
      userId,
      depart: "Gare de Lyon",
      arrivee: "Roissy CDG",
      dateHeure: new Date("2026-01-15T08:00:00Z"),
      nombrePassagers: 1,
      montantEstime: 6500,
      statut: "TERMINEE",
      ...data,
    },
  });
}
