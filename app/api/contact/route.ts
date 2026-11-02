import { NextResponse } from "next/server";
import { envoyerAccuseContact, envoyerMessageContact } from "@/lib/email";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { contactSchema } from "@/lib/validations/contact";

export async function POST(request: Request) {
  const limit = rateLimit(`contact:${clientIp(request)}`, 5, 60 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Trop de messages envoyés. Réessayez plus tard." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 },
    );
  }

  // Piège anti-spam : un champ invisible pour les humains, souvent rempli par les bots.
  // On répond "ok" sans rien envoyer pour ne pas les alerter.
  if (parsed.data.societe) {
    return NextResponse.json({ ok: true });
  }

  await envoyerMessageContact(parsed.data);
  envoyerAccuseContact({ to: parsed.data.email, nom: parsed.data.nom }).catch((error) => {
    console.error("[contact] accusé de réception non envoyé", error);
  });

  return NextResponse.json({ ok: true });
}
