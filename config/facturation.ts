// Règles de facturation. Les mentions s'ajoutent aux informations de config/legal.ts.
export const facturation = {
  /** Particulier : payable à réception. */
  delaiParticulierJours: 0,
  /** Client professionnel (société renseignée) : délai par défaut. */
  delaiProJours: 30,
  /** Mentions obligatoires sur les factures entre professionnels. */
  mentionPro:
    "En cas de retard de paiement : pénalités au taux de trois fois le taux d’intérêt légal et indemnité forfaitaire pour frais de recouvrement de 40 € (art. L441-10 et D441-5 du Code de commerce). Pas d’escompte pour paiement anticipé.",
  designationCourse: "Transport de personnes",
} as const;
