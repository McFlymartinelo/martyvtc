import type { Metadata } from "next";
import { Clock3, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Card } from "@/src/aura/react";
import { ContactForm } from "@/components/contact/ContactForm";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contacter ${brand.legalName} pour une course VTC, un devis ou une demande particulière.`,
};

const CONTACTS = [
  {
    icon: Phone,
    label: "Téléphone",
    value: brand.contact.telephone,
    href: `tel:${brand.contact.telephone.replace(/\s/g, "")}`,
    hint: "Du lundi au dimanche, 7 h – 23 h",
  },
  {
    icon: Mail,
    label: "E-mail",
    value: brand.contact.email,
    href: `mailto:${brand.contact.email}`,
    hint: "Réponse sous quelques heures",
  },
  {
    icon: MapPin,
    label: "Zone",
    value: brand.contact.zone,
    href: undefined,
    hint: `${brand.contact.ville} et alentours`,
  },
];

export default function ContactPage() {
  return (
    <section className="site-section border-t-0">
      <div className="site-wrap grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <p className="eyebrow">Contact</p>
          <h1 className="display-title mt-3">
            Un message.
            <br />
            Une réponse.
          </h1>
          <p className="lead mt-5 max-w-md">
            Une question sur un trajet, un devis pour un événement, une demande particulière : écrivez-moi
            directement.
          </p>

          <div className="mt-8 grid gap-3">
            {CONTACTS.map((contact) => {
              const content = (
                <div className="flex items-start gap-3">
                  <span className="aura-row__icon">
                    <contact.icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] muted">{contact.label}</p>
                    <p className="mt-0.5 break-words text-sm font-semibold text-paper">{contact.value}</p>
                    <p className="mt-0.5 text-xs muted">{contact.hint}</p>
                  </div>
                </div>
              );
              return contact.href ? (
                <a key={contact.label} href={contact.href} className="surface-card transition-colors hover:border-line-strong">
                  {content}
                </a>
              ) : (
                <div key={contact.label} className="surface-card">
                  {content}
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <WhatsAppButton message={`Bonjour ${brand.prenom}, je vous contacte depuis le site.`} label="Écrire sur WhatsApp" />
          </div>

          <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed muted">
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
            Pour une course dans moins de 2 heures, privilégiez le téléphone ou WhatsApp.
          </p>
        </div>

        <Card className="lg:p-8">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-accent-soft text-accent-strong">
              <MessageCircle className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-xl font-semibold tracking-[-0.03em]">Écrivez-moi</h2>
              <p className="text-xs muted">Les champs marqués sont nécessaires pour vous répondre.</p>
            </div>
          </div>
          <div className="mt-6">
            <ContactForm />
          </div>
        </Card>
      </div>
    </section>
  );
}
