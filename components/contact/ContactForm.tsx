"use client";

import Link from "next/link";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { CheckCircle2, Send } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { contactSchema, type ContactInput } from "@/lib/validations/contact";
import { Button, Input, Textarea } from "@/src/aura/react";

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();
  const form = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { nom: "", email: "", telephone: "", message: "", consentement: undefined, societe: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(undefined);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Envoi impossible.");
        return;
      }
      setSent(true);
      form.reset();
    } catch {
      setError("Envoi impossible. Vérifiez votre réseau et réessayez.");
    }
  });

  if (sent) {
    return (
      <div className="rounded-[22px] border border-success/40 bg-success/5 p-6">
        <CheckCircle2 className="h-6 w-6 text-success" aria-hidden />
        <h2 className="mt-4 font-display text-2xl font-semibold tracking-[-0.03em]">Message reçu.</h2>
        <p className="mt-2 text-sm leading-relaxed muted">
          Je vous réponds généralement sous quelques heures. Pour une demande urgente, WhatsApp reste le plus rapide.
        </p>
        <Button variant="outline" className="mt-5" onClick={() => setSent(false)}>
          Envoyer un autre message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] h-0 w-0 opacity-0"
        {...form.register("societe")}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Nom"
          autoComplete="name"
          placeholder="Votre nom"
          error={form.formState.errors.nom?.message}
          {...form.register("nom")}
        />
        <Input
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="vous@exemple.fr"
          error={form.formState.errors.email?.message}
          {...form.register("email")}
        />
      </div>

      <Input
        label="Téléphone (optionnel)"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        placeholder="06 12 34 56 78"
        {...form.register("telephone")}
      />

      <Textarea
        label="Message"
        rows={5}
        placeholder="Trajet, dates, nombre de passagers…"
        error={form.formState.errors.message?.message}
        {...form.register("message")}
      />

      <label className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 text-sm">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--aura-accent)]" {...form.register("consentement")} />
        <span className="text-[color:var(--aura-ink-2)]">
          J&apos;accepte que ces informations soient utilisées pour me recontacter, conformément à la{" "}
          <Link href="/confidentialite" className="link-accent">
            politique de confidentialité
          </Link>
          .
        </span>
      </label>
      {form.formState.errors.consentement?.message ? (
        <p className="aura-error-text">{form.formState.errors.consentement.message}</p>
      ) : null}

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <Button type="submit" loading={form.formState.isSubmitting} icon={<Send className="h-4 w-4" />}>
        Envoyer le message
      </Button>
    </form>
  );
}
