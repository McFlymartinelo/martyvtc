"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { signIn } from "next-auth/react";
import { Eye, EyeOff, LogIn, UserPlus } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { connexionSchema, inscriptionSchema, type ConnexionInput, type InscriptionInput } from "@/lib/validations/auth";
import { safeCallbackUrl } from "@/lib/utils";
import { Button, Input } from "@/src/aura/react";

function PasswordField({
  label,
  autoComplete,
  error,
  register,
}: {
  label: string;
  autoComplete: string;
  error?: string;
  register: UseFormRegisterReturn;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        label={label}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        className="pr-12"
        error={error}
        {...register}
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        className="absolute right-2 top-[30px] grid h-9 w-9 place-items-center rounded-lg text-muted hover:text-paper"
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function ConnexionForm({ googleEnabled = false }: { googleEnabled?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = safeCallbackUrl(params.get("callbackUrl"));
  const [error, setError] = useState<string>();
  const form = useForm<ConnexionInput>({
    resolver: zodResolver(connexionSchema),
    defaultValues: { email: "", motDePasse: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(undefined);
    try {
      const result = await signIn("credentials", { ...values, redirect: false });
      if (result?.error) {
        setError("E-mail ou mot de passe incorrect.");
        return;
      }

      const requested = params.get("callbackUrl");
      if (requested) {
        router.push(callbackUrl);
        router.refresh();
        return;
      }

      const session = (await fetch("/api/auth/session").then((response) => response.json())) as {
        user?: { role?: string };
      };
      router.push(session.user?.role === "ADMIN" ? "/admin" : "/compte");
      router.refresh();
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau et réessayez.");
    }
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <Input
        label="E-mail"
        type="email"
        autoComplete="email"
        placeholder="vous@exemple.fr"
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />

      <div>
        <PasswordField
          label="Mot de passe"
          autoComplete="current-password"
          error={form.formState.errors.motDePasse?.message}
          register={form.register("motDePasse")}
        />
        <div className="mt-2 text-right">
          <Link href="/contact" className="text-xs muted underline decoration-line-strong underline-offset-4 hover:text-paper">
            Mot de passe oublié ?
          </Link>
        </div>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <Button type="submit" size="lg" block loading={form.formState.isSubmitting} icon={<LogIn className="h-4 w-4" />}>
        Se connecter
      </Button>

      {googleEnabled ? (
        <>
          <div className="flex items-center gap-3 text-xs muted">
            <span className="h-px flex-1 bg-line" />
            ou
            <span className="h-px flex-1 bg-line" />
          </div>
          <Button
            type="button"
            variant="outline"
            block
            onClick={() => void signIn("google", { callbackUrl })}
          >
            Continuer avec Google
          </Button>
        </>
      ) : null}

      <p className="text-center text-sm muted">
        Pas encore de compte ?{" "}
        <Link href={`/inscription?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="link-accent">
          Créer un accès
        </Link>
      </p>
    </form>
  );
}

export function InscriptionForm({ googleEnabled = false }: { googleEnabled?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = safeCallbackUrl(params.get("callbackUrl"));
  const [error, setError] = useState<string>();
  const form = useForm<InscriptionInput>({
    resolver: zodResolver(inscriptionSchema),
    defaultValues: { nom: "", email: "", telephone: "", motDePasse: "", confirmation: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(undefined);

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "Inscription impossible.");
        return;
      }

      const login = await signIn("credentials", {
        email: values.email,
        motDePasse: values.motDePasse,
        redirect: false,
      });

      if (login?.error) {
        router.push("/connexion");
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Inscription impossible. Vérifiez votre réseau et réessayez.");
    }
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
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
      <Input
        label="Téléphone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="06 12 34 56 78"
        hint="Pour vous joindre en cas de retard ou de changement."
        error={form.formState.errors.telephone?.message}
        {...form.register("telephone")}
      />
      <PasswordField
        label="Mot de passe"
        autoComplete="new-password"
        error={form.formState.errors.motDePasse?.message}
        register={form.register("motDePasse")}
      />
      <PasswordField
        label="Confirmation"
        autoComplete="new-password"
        error={form.formState.errors.confirmation?.message}
        register={form.register("confirmation")}
      />

      <p className="text-xs leading-relaxed muted">
        8 caractères minimum. En créant un compte, vous acceptez nos{" "}
        <Link href="/cgv" className="link-accent">
          CGV
        </Link>{" "}
        et notre{" "}
        <Link href="/confidentialite" className="link-accent">
          politique de confidentialité
        </Link>
        .
      </p>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <Button type="submit" size="lg" block loading={form.formState.isSubmitting} icon={<UserPlus className="h-4 w-4" />}>
        Créer mon compte
      </Button>

      {googleEnabled ? (
        <Button type="button" variant="outline" block onClick={() => void signIn("google", { callbackUrl })}>
          Continuer avec Google
        </Button>
      ) : null}

      <p className="text-center text-sm muted">
        Déjà client ?{" "}
        <Link href={`/connexion?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="link-accent">
          Se connecter
        </Link>
      </p>
    </form>
  );
}
