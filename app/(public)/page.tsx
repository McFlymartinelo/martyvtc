import { ArrowUpRight, MapPin } from "lucide-react";
import { PwaInstallCard } from "@/src/aura/react";
import { AvailabilityPreview } from "@/components/home/AvailabilityPreview";
import { Faq } from "@/components/home/Faq";
import { Hero } from "@/components/home/Hero";
import { Reviews } from "@/components/home/Reviews";
import { Services } from "@/components/home/Services";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { brand } from "@/config/brand";
import { zones } from "@/config/tarifs";
import { getHomeStats } from "@/lib/stats";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const stats = await getHomeStats();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TaxiService",
    name: brand.legalName,
    description: brand.description,
    url: siteUrl(),
    telephone: brand.contact.telephone,
    email: brand.contact.email,
    image: `${siteUrl()}/og.png`,
    priceRange: "€€",
    areaServed: zones.map((zone) => ({ "@type": "Place", name: zone.label })),
    address: { "@type": "PostalAddress", addressLocality: brand.contact.ville, addressCountry: "FR" },
    ...(brand.social.instagram ? { sameAs: [brand.social.instagram] } : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero stats={stats} />
      <Services />
      <Reviews />
      <AvailabilityPreview />

      <section className="site-section">
        <div className="site-wrap">
          <p className="eyebrow">
            <MapPin className="h-3.5 w-3.5" /> Zones desservies
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {zones.map((zone) => (
              <span
                key={zone.id}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm"
              >
                <span className="font-semibold text-paper">{zone.label}</span>
                <span className="text-xs muted">{zone.hint}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      <Faq />

      <section className="site-section">
        <div className="site-wrap">
          <div className="relative overflow-hidden rounded-[28px] border border-line-strong bg-surface p-6 sm:p-10">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_120%_at_100%_0%,color-mix(in_oklab,var(--aura-accent)_18%,transparent),transparent_62%)]"
            />
            <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
              <div>
                <p className="eyebrow">Prêt à partir</p>
                <h2 className="display-title mt-3 max-w-2xl">
                  Un trajet.
                  <br />
                  Un chauffeur.
                  <br />
                  <span className="text-accent">{brand.name}.</span>
                </h2>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <ButtonLink href="/reservation" size="lg">
                  Réserver un trajet <ArrowUpRight className="h-4 w-4" />
                </ButtonLink>
                <WhatsAppButton />
              </div>
            </div>
          </div>

          <div className="mt-6">
            <PwaInstallCard
              appName={brand.legalName}
              title="Installer Marty sur votre téléphone"
              description="Accès direct, plein écran et réservation plus rapide."
            />
          </div>
        </div>
      </section>
    </>
  );
}
