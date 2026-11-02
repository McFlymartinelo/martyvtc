import { Badge, type BadgeTone } from "@/src/aura/react";
import { statutPaiementLabels, statutReservationLabels } from "@/lib/labels";
import type { StatutPaiement, StatutReservation } from "@prisma/client";

const RESERVATION_TONE: Record<StatutReservation, BadgeTone> = {
  EN_ATTENTE: "warn",
  CONFIRMEE: "success",
  TERMINEE: "neutral",
  ANNULEE: "danger",
};

const PAIEMENT_TONE: Record<StatutPaiement, BadgeTone> = {
  EN_ATTENTE: "warn",
  PAYE: "success",
  ECHOUE: "danger",
  REMBOURSE: "neutral",
};

export function ReservationStatus({ statut }: { statut: StatutReservation }) {
  return <Badge tone={RESERVATION_TONE[statut]}>{statutReservationLabels[statut]}</Badge>;
}

export function PaymentStatus({ statut }: { statut: StatutPaiement }) {
  return <Badge tone={PAIEMENT_TONE[statut]}>{statutPaiementLabels[statut]}</Badge>;
}
