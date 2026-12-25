import { Resend } from "resend";
import { brand } from "@/config/brand";
import { formatEuros, siteUrl } from "@/lib/utils";

type MailPayload = {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
};

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(title: string, content: string) {
  return `<!doctype html>
<html lang="fr">
  <body style="margin:0;background:#f3ede0;color:#1b1b18;font-family:'Source Serif 4',Georgia,'Times New Roman',serif">
    <div style="max-width:560px;margin:0 auto;padding:32px 20px">
      <p style="margin:0 0 24px"><img src="${siteUrl()}/icons/logo-email.png" width="188" height="32" alt="${escapeHtml(brand.name)}" style="display:block;border:0;font:600 20px Georgia,serif;color:#173a2e" /></p>
      <div style="background:#fbf8f1;border:1px solid #d3c9b4;border-radius:4px;padding:24px">
        <h1 style="margin:0 0 16px;font-size:24px;font-weight:600;line-height:1.2;color:#1b1b18">${escapeHtml(title)}</h1>
        <div style="font-size:16px;line-height:1.6;color:#4a4740">${content}</div>
      </div>
      <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#6f6a5f">
        ${escapeHtml(brand.legalName)} · ${escapeHtml(brand.contact.telephone)}<br />
        ${escapeHtml(brand.contact.email)} · ${escapeHtml(brand.contact.zone)}
      </p>
    </div>
  </body>
</html>`;
}

async function sendOrLog(payload: MailPayload) {
  const from = process.env.EMAIL_FROM ?? `${brand.name} <noreply@example.com>`;
  const resend = getResend();

  if (!resend) {
    console.info("[email:dev]", { from, ...payload });
    return;
  }

  await resend.emails.send({ from, ...payload });
}

export async function envoyerConfirmationReservation(params: {
  to: string;
  nom: string;
  depart: string;
  arrivee: string;
  dateLabel: string;
  statut: string;
}) {
  const safe = {
    nom: escapeHtml(params.nom),
    depart: escapeHtml(params.depart),
    arrivee: escapeHtml(params.arrivee),
    dateLabel: escapeHtml(params.dateLabel),
    statut: escapeHtml(params.statut),
  };

  await sendOrLog({
    to: params.to,
    subject: `Réservation ${brand.name} — ${params.statut}`,
    html: layout(
      "Votre trajet est enregistré",
      `<p style="margin:0 0 12px">Bonjour ${safe.nom},</p>
       <p style="margin:0 0 16px">Votre réservation est bien enregistrée. Statut : <strong style="color:#1b1b18">${safe.statut}</strong>.</p>
       <p style="margin:0 0 4px"><strong style="color:#1b1b18">${safe.depart}</strong> → <strong style="color:#1b1b18">${safe.arrivee}</strong></p>
       <p style="margin:0">${safe.dateLabel}</p>`,
    ),
  });
}

export async function envoyerRecuPaiement(params: {
  to: string;
  nom: string;
  depart: string;
  arrivee: string;
  dateLabel: string;
  montantCents: number;
  /** Course annulée avant l'arrivée du paiement. */
  annulee?: boolean;
}) {
  const safe = {
    nom: escapeHtml(params.nom),
    depart: escapeHtml(params.depart),
    arrivee: escapeHtml(params.arrivee),
    dateLabel: escapeHtml(params.dateLabel),
  };
  const fin = params.annulee
    ? `Cette course avait été annulée avant votre paiement : il vous sera remboursé. Une question ? Appelez-moi au ${escapeHtml(brand.contact.telephone)}.`
    : "Merci. À très vite à bord.";

  await sendOrLog({
    to: params.to,
    subject: params.annulee ? `Paiement à rembourser — ${brand.name}` : `Reçu de paiement — ${brand.name}`,
    html: layout(
      "Paiement reçu",
      `<p style="margin:0 0 12px">Bonjour ${safe.nom},</p>
       <p style="margin:0 0 16px">Nous avons bien reçu votre paiement de <strong style="color:#173a2e">${escapeHtml(
         formatEuros(params.montantCents),
       )}</strong>.</p>
       <p style="margin:0 0 4px"><strong style="color:#1b1b18">${safe.depart}</strong> → <strong style="color:#1b1b18">${safe.arrivee}</strong></p>
       <p style="margin:0">${safe.dateLabel}</p>
       <p style="margin:16px 0 0">${fin}</p>`,
    ),
  });
}

export async function envoyerMessageContact(params: {
  nom: string;
  email: string;
  telephone?: string;
  message: string;
}) {
  const safe = {
    nom: escapeHtml(params.nom),
    email: escapeHtml(params.email),
    telephone: escapeHtml(params.telephone ?? ""),
    message: escapeHtml(params.message).replace(/\n/g, "<br/>"),
  };

  await sendOrLog({
    to: brand.contact.email,
    replyTo: params.email,
    subject: `Nouveau message — ${params.nom.replace(/[\r\n]+/g, " ")}`,
    html: layout(
      "Nouveau message depuis le site",
      `<p style="margin:0 0 12px"><strong style="color:#1b1b18">${safe.nom}</strong><br />
       ${safe.email}${safe.telephone ? `<br />${safe.telephone}` : ""}</p>
       <p style="margin:0">${safe.message}</p>`,
    ),
  });
}

export async function envoyerAccuseContact(params: { to: string; nom: string }) {
  await sendOrLog({
    to: params.to,
    subject: `Message reçu — ${brand.name}`,
    html: layout(
      "Message bien reçu",
      `<p style="margin:0 0 12px">Bonjour ${escapeHtml(params.nom)},</p>
       <p style="margin:0">Votre message a bien été reçu. Je vous réponds généralement sous quelques heures.</p>
       <p style="margin:16px 0 0">Pour une demande urgente, le plus rapide reste WhatsApp au ${escapeHtml(
         brand.contact.telephone,
       )}.</p>`,
    ),
  });
}

export async function envoyerBienvenue(params: { to: string; nom: string }) {
  await sendOrLog({
    to: params.to,
    subject: `Bienvenue chez ${brand.name}`,
    html: layout(
      "Votre compte est prêt",
      `<p style="margin:0 0 12px">Bonjour ${escapeHtml(params.nom)},</p>
       <p style="margin:0">Votre accès est créé. Vous pouvez dès maintenant réserver un trajet, suivre vos courses et retrouver vos reçus depuis votre espace client.</p>
       <p style="margin:16px 0 0"><a href="${siteUrl()}/reservation" style="display:inline-block;background:#173a2e;color:#f3ede0;font-weight:600;padding:12px 18px;border-radius:2px;text-decoration:none">Réserver un trajet</a></p>`,
    ),
  });
}

export async function envoyerDevisClient(params: {
  to: string;
  nom: string;
  reference: string;
  objet: string | null;
  totalCents: number;
  validiteLabel: string;
  lien: string;
  message: string | null;
}) {
  const bouton = `<a href="${escapeHtml(params.lien)}" style="display:inline-block;background:#173a2e;color:#f3ede0;font-weight:600;padding:12px 18px;border-radius:2px;text-decoration:none">Voir et accepter le devis</a>`;
  await sendOrLog({
    to: params.to,
    replyTo: brand.contact.email,
    subject: `Devis ${params.reference} — ${brand.name}`,
    html: layout(
      `Votre devis ${params.reference}`,
      `<p style="margin:0 0 12px">Bonjour ${escapeHtml(params.nom)},</p>
       ${params.message ? `<p style="margin:0 0 12px">${escapeHtml(params.message).replace(/\n/g, "<br/>")}</p>` : ""}
       <p style="margin:0 0 4px">${params.objet ? `<strong style="color:#1b1b18">${escapeHtml(params.objet)}</strong><br />` : ""}
       Montant : <strong style="color:#173a2e">${escapeHtml(formatEuros(params.totalCents))} TTC</strong>, prix fixe.</p>
       <p style="margin:0 0 16px">Valable jusqu’au ${escapeHtml(params.validiteLabel)}.</p>
       <p style="margin:0">${bouton}</p>
       <p style="margin:16px 0 0;font-size:12px;color:#6f6a5f">Le lien ouvre le devis complet. Vous pourrez l’accepter ou le refuser en un clic.</p>`,
    ),
  });
}

export async function notifierReponseDevis(params: {
  reference: string;
  client: string;
  accepte: boolean;
  totalCents: number;
  lienAdmin: string;
}) {
  const verbe = params.accepte ? "accepté" : "refusé";
  await sendOrLog({
    to: brand.contact.email,
    subject: `Devis ${params.reference} ${verbe} par ${params.client.replace(/[\r\n]+/g, " ")}`,
    html: layout(
      `Devis ${verbe}`,
      `<p style="margin:0 0 12px"><strong style="color:#1b1b18">${escapeHtml(params.client)}</strong> a ${verbe} le devis ${escapeHtml(params.reference)} (${escapeHtml(formatEuros(params.totalCents))} TTC).</p>
       ${params.accepte ? `<p style="margin:0 0 16px">Il reste à le convertir en course depuis le bureau.</p>` : ""}
       <p style="margin:0"><a href="${escapeHtml(params.lienAdmin)}" style="color:#173a2e">Ouvrir le devis</a></p>`,
    ),
  });
}

export async function envoyerFactureClient(params: {
  to: string;
  nom: string;
  reference: string;
  avoir: boolean;
  totalCents: number;
  resteCents: number;
  echeanceLabel: string;
  lien: string;
}) {
  const quoi = params.avoir ? "avoir" : "facture";
  const reglement = params.avoir
    ? ""
    : params.resteCents > 0
      ? `<p style="margin:0 0 16px">Reste à régler : <strong style="color:#173a2e">${escapeHtml(formatEuros(params.resteCents))}</strong>, avant le ${escapeHtml(params.echeanceLabel)}.</p>`
      : `<p style="margin:0 0 16px">Elle est entièrement réglée. Merci.</p>`;
  await sendOrLog({
    to: params.to,
    replyTo: brand.contact.email,
    subject: `${params.avoir ? "Avoir" : "Facture"} ${params.reference} — ${brand.name}`,
    html: layout(
      `Votre ${quoi} ${params.reference}`,
      `<p style="margin:0 0 12px">Bonjour ${escapeHtml(params.nom)},</p>
       <p style="margin:0 0 12px">Vous trouverez ci-dessous votre ${quoi} d’un montant de <strong style="color:#1b1b18">${escapeHtml(formatEuros(Math.abs(params.totalCents)))} TTC</strong>.</p>
       ${reglement}
       <p style="margin:0"><a href="${escapeHtml(params.lien)}" style="display:inline-block;background:#173a2e;color:#f3ede0;font-weight:600;padding:12px 18px;border-radius:2px;text-decoration:none">Voir et télécharger</a></p>`,
    ),
  });
}
