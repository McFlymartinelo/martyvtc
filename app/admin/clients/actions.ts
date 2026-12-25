"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { exigerAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

const vide = (v: string | undefined) => (v && v.trim() ? v.trim() : null);

const clientSchema = z.object({
  name: z.string().trim().min(2, "Nom requis.").max(120),
  telephone: z.string().trim().max(30).optional().transform(vide),
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform(vide)
    .refine((v) => v == null || z.string().email().safeParse(v).success, "E-mail invalide."),
  societe: z.string().trim().max(120).optional().transform(vide),
  adresseHabituelle: z.string().trim().max(300).optional().transform(vide),
  adresseFacturation: z.string().trim().max(400).optional().transform(vide),
  etiquettes: z.string().max(400).optional(),
  notesClient: z.string().trim().max(2000).optional().transform(vide),
});

export type ClientInput = z.input<typeof clientSchema>;

/** « fidèle, VIP ,, siège enfant » → ["fidèle", "VIP", "siège enfant"] */
function lireEtiquettes(v: string | undefined) {
  const vues = new Set<string>();
  return (v ?? "")
    .split(",")
    .map((t) => t.trim().slice(0, 40))
    .filter((t) => t && !vues.has(t.toLowerCase()) && vues.add(t.toLowerCase()))
    .slice(0, 12);
}

function rafraichir() {
  revalidatePath("/admin", "layout");
}

export async function enregistrerClient(id: string | null, input: ClientInput): Promise<ActionResult> {
  await exigerAdmin();
  const parsed = clientSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Données invalides." };
  const { etiquettes, ...d } = parsed.data;
  if (!d.telephone && !d.email) return { ok: false, error: "Indiquez au moins un téléphone ou un e-mail." };
  const data = { ...d, email: d.email?.toLowerCase() ?? null, etiquettes: lireEtiquettes(etiquettes) };
  try {
    if (id) {
      const existe = await prisma.user.count({ where: { id, role: "CLIENT" } });
      if (!existe) return { ok: false, error: "Client introuvable." };
      await prisma.user.update({ where: { id }, data });
      rafraichir();
      return { ok: true, id };
    }
    const u = await prisma.user.create({ data: { ...data, role: "CLIENT" } });
    rafraichir();
    return { ok: true, id: u.id };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { ok: false, error: "Un client utilise déjà cet e-mail." };
    console.error("[admin] enregistrerClient", e);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

export async function enregistrerNotes(id: string, notes: string): Promise<ActionResult> {
  await exigerAdmin();
  const n = await prisma.user.updateMany({ where: { id, role: "CLIENT" }, data: { notesClient: notes.trim().slice(0, 2000) || null } });
  if (!n.count) return { ok: false, error: "Client introuvable." };
  rafraichir();
  return { ok: true };
}

export async function ajouterNoteJournal(id: string, texte: string): Promise<ActionResult> {
  await exigerAdmin();
  const t = texte.trim().slice(0, 1000);
  if (!t) return { ok: false, error: "Note vide." };
  const existe = await prisma.user.count({ where: { id, role: "CLIENT" } });
  if (!existe) return { ok: false, error: "Client introuvable." };
  await prisma.noteClient.create({ data: { userId: id, texte: t } });
  rafraichir();
  return { ok: true };
}

export async function supprimerNoteJournal(noteId: string): Promise<ActionResult> {
  await exigerAdmin();
  await prisma.noteClient.delete({ where: { id: noteId } }).catch(() => undefined);
  rafraichir();
  return { ok: true };
}

/** Seulement un client sans historique (ni course, ni devis, ni facture) et sans compte en ligne. */
export async function supprimerClient(id: string): Promise<ActionResult> {
  await exigerAdmin();
  const u = await prisma.user.findFirst({
    where: { id, role: "CLIENT" },
    select: { motDePasseHash: true, _count: { select: { reservations: true, devis: true, factures: true, accounts: true } } },
  });
  if (!u) return { ok: false, error: "Client introuvable." };
  if (u._count.reservations || u._count.devis || u._count.factures) {
    return { ok: false, error: "Ce client a un historique (courses, devis ou factures) : il ne peut pas être supprimé." };
  }
  if (u.motDePasseHash || u._count.accounts) return { ok: false, error: "Ce client a un compte en ligne : la suppression se fait à sa demande, depuis son compte." };
  await prisma.user.delete({ where: { id } });
  rafraichir();
  return { ok: true };
}
