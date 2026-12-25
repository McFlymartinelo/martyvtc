import { afterAll, beforeEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { connecter } from "./outils";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/email", () => ({
  envoyerFactureClient: vi.fn(),
  envoyerDevisClient: vi.fn(),
  notifierReponseDevis: vi.fn(),
  envoyerRecuPaiement: vi.fn(),
}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  unstable_cache: <T>(fn: T) => fn,
}));

beforeEach(async () => {
  vi.clearAllMocks();
  const [{ base }] = await prisma.$queryRaw<{ base: string }[]>`SELECT current_database() AS base`;
  if (!base.endsWith("_test")) throw new Error(`Refusé : ${base} n'est pas une base de test.`);
  // avoirs avant factures : la base interdit de supprimer une facture qui a un avoir
  await prisma.$transaction([
    prisma.reservation.deleteMany(),
    prisma.devis.deleteMany(),
    prisma.facture.deleteMany({ where: { type: "AVOIR" } }),
    prisma.facture.deleteMany(),
    prisma.disponibilite.deleteMany(),
    prisma.reglage.deleteMany(),
    prisma.user.deleteMany(),
  ]);
  await connecter("ADMIN");
});

afterAll(() => prisma.$disconnect());
