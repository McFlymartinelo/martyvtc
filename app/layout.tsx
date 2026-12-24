import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { DM_Sans, Source_Serif_4, Space_Grotesk } from "next/font/google";
import { brand } from "@/config/brand";
import { AppProviders } from "@/components/providers/AppProviders";
import { PwaBridge } from "@/components/providers/PwaBridge";
import { siteUrl } from "@/lib/utils";
import "@/src/aura/aura.css";
import "./globals.css";
import "./admin/bureau.css";

const display = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
  display: "swap",
});

const body = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// Police de l'admin (« le bureau », passe C) : non préchargée pour ne pas alourdir le site public.
const bureau = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-bureau",
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  applicationName: brand.legalName,
  title: {
    default: `${brand.name} — ${brand.tagline}`,
    template: `%s · ${brand.name}`,
  },
  description: brand.description,
  keywords: [
    `VTC ${brand.contact.ville}`,
    "chauffeur privé",
    "VTC aéroport",
    "CDG",
    "Orly",
    brand.contact.zone,
  ],
  authors: [{ name: brand.legalName }],
  creator: brand.legalName,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: brand.name,
    url: siteUrl(),
    title: `${brand.name} — ${brand.tagline}`,
    description: brand.description,
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: `${brand.legalName} — ${brand.tagline}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${brand.name} — ${brand.tagline}`,
    description: brand.description,
    images: ["/og.png"],
  },
  appleWebApp: {
    capable: true,
    title: brand.name,
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
  category: "travel",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
  themeColor: "#070707",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cssVars = {
    "--background": brand.colors.background,
    "--foreground": brand.colors.secondary,
    "--accent": brand.colors.accent,
    "--accent-foreground": brand.colors.accentForeground,
    "--secondary": brand.colors.secondary,
    "--surface": brand.colors.surface,
    "--surface-raised": brand.colors.surfaceRaised,
    "--border": brand.colors.border,
    "--muted": brand.colors.muted,
    "--danger": brand.colors.danger,
  } as CSSProperties;

  return (
    <html lang="fr" data-theme="dark" data-accent="marty" suppressHydrationWarning>
      <body
        className={`${display.variable} ${body.variable} ${bureau.variable} aura-app font-sans antialiased`}
        style={cssVars}
      >
        <a
          href="#contenu"
          className="sr-only z-[100] rounded-full bg-accent px-4 py-3 font-semibold text-accent-fg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Aller au contenu
        </a>
        <AppProviders>
          <PwaBridge />
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
