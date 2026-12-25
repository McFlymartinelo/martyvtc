import { NextResponse } from "next/server";
import { estAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!(await estAdmin())) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  const j = await prisma.justificatif.findUnique({ where: { id: params.id } });
  if (!j) return NextResponse.json({ error: "Introuvable." }, { status: 404 });
  return new NextResponse(new Uint8Array(j.contenu), {
    headers: {
      "Content-Type": j.type,
      "Content-Length": String(j.contenu.length),
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(j.nom)}`,
      "Cache-Control": "private, max-age=3600",
      // une image déposée ne doit jamais exécuter de script dans le domaine
      // (pas pour les PDF : la visionneuse de Chrome refuse de s'ouvrir en mode sandbox)
      ...(j.type === "application/pdf" ? {} : { "Content-Security-Policy": "default-src 'none'; img-src 'self'; sandbox" }),
    },
  });
}
