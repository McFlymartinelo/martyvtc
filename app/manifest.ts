import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { icone } from "@/lib/icones";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${brand.legalName} — ${brand.tagline}`,
    short_name: brand.name,
    description: brand.description,
    lang: "fr",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "any",
    background_color: brand.colors.background,
    theme_color: brand.colors.accent,
    categories: ["travel", "lifestyle"],
    icons: [
      {
        src: icone("icon-192.png"),
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: icone("icon-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: icone("maskable-192.png"),
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: icone("maskable-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: icone("icon.svg"),
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "Réserver un trajet",
        short_name: "Réserver",
        url: "/reservation",
        icons: [{ src: icone("icon-192.png"), sizes: "192x192" }],
      },
      {
        name: "Mon compte",
        short_name: "Compte",
        url: "/compte",
        icons: [{ src: icone("icon-192.png"), sizes: "192x192" }],
      },
    ],
  };
}
