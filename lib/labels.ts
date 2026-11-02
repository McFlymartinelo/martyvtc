import type { StatutPaiement, StatutReservation } from "@prisma/client";

export const statutReservationLabels: Record<StatutReservation, string> = {
  EN_ATTENTE: "En attente",
  CONFIRMEE: "Confirmée",
  TERMINEE: "Terminée",
  ANNULEE: "Annulée",
};

export const statutPaiementLabels: Record<StatutPaiement, string> = {
  EN_ATTENTE: "En attente",
  PAYE: "Payé",
  ECHOUE: "Échoué",
  REMBOURSE: "Remboursé",
};

export const typeCourseLabels: Record<string, string> = {
  ville: "Ville",
  aeroport: "Aéroport",
  disposition: "Disposition",
};
