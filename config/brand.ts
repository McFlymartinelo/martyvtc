export const brand = {
  name: "Marty VTC",
  /** Prénom du chauffeur, pour les phrases à la première personne. */
  prenom: "Marty",
  legalName: "Marty VTC",
  tagline: "Le trajet, sans le théâtre.",
  description:
    "Chauffeur VTC indépendant. Ponctuel, discret, véhicule premium. Réservation en quelques secondes — sans plateforme, sans surprise.",
  logo: "/logo.svg",
  colors: {
    accent: "#173A2E",
    accentForeground: "#F3EDE0",
    secondary: "#1B1B18",
    background: "#F3EDE0",
    surface: "#FBF8F1",
    surfaceRaised: "#E9E1D0",
    border: "#D3C9B4",
    muted: "#6F6A5F",
    danger: "#A8322A",
  },
  fonts: {
    display: "Source Serif 4",
    body: "Source Serif 4",
  },
  contact: {
    email: "contact@example.com",
    telephone: "+33 6 00 00 00 00",
    whatsapp: "+33600000000",
    ville: "Paris",
    zone: "Île-de-France & aéroports",
  },
  social: {
    instagram: "https://instagram.com",
    linkedin: "",
  },
  paiementAvantCourse: true,
  acomptePourcent: 30,
} as const;

export type Brand = typeof brand;
