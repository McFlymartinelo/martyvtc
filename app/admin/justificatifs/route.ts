import { NextResponse } from "next/server";
import { estAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const TAILLE_MAX = 6 * 1024 * 1024;

/** Type réel du fichier d'après ses premiers octets (on ne se fie pas au type annoncé). */
function typeReel(b: Uint8Array): string | null {
  const commence = (...sig: number[]) => sig.every((x, i) => b[i] === x);
  if (commence(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (commence(0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (commence(0x25, 0x50, 0x44, 0x46)) return "application/pdf";
  if (commence(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  // HEIC/HEIF (photos d'iPhone) : boîte « ftyp » suivie d'une marque heic/heix/mif1…
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) {
    const marque = String.fromCharCode(b[8], b[9], b[10], b[11]);
    if (["heic", "heix", "hevc", "mif1", "msf1"].includes(marque)) return "image/heic";
  }
  return null;
}

/** Dépôt d'un justificatif (photo de ticket ou PDF). Renvoie son identifiant. */
export async function POST(req: Request) {
  if (!(await estAdmin())) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const fichier = form?.get("fichier");
  if (!(fichier instanceof File)) return NextResponse.json({ error: "Aucun fichier." }, { status: 400 });
  if (fichier.size > TAILLE_MAX) return NextResponse.json({ error: "Fichier trop lourd (6 Mo au plus)." }, { status: 413 });

  const contenu = new Uint8Array(await fichier.arrayBuffer());
  const type = typeReel(contenu);
  if (!type) return NextResponse.json({ error: "Format accepté : photo (JPEG, PNG, WebP, HEIC) ou PDF." }, { status: 415 });

  const nom = (fichier.name || "justificatif").normalize("NFC").replace(/[\u0000-\u001f"\\/<>:|?*]/g, "_").slice(0, 120);
  const j = await prisma.justificatif.create({ data: { nom, type, taille: fichier.size, contenu: Buffer.from(contenu) }, select: { id: true, nom: true, type: true } });

  // fichiers déposés puis abandonnés (formulaire fermé sans enregistrer)
  await prisma.justificatif
    .deleteMany({ where: { depense: null, document: null, createdAt: { lt: new Date(Date.now() - 864e5) } } })
    .catch(() => undefined);

  return NextResponse.json(j);
}
