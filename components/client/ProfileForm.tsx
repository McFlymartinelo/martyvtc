"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Save } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button, Input } from "@/src/aura/react";

export function ProfileForm({
  initialName,
  initialTelephone,
  email,
}: {
  initialName: string;
  initialTelephone: string;
  email: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [telephone, setTelephone] = useState(initialTelephone);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(undefined);
    setSaved(false);

    try {
      const response = await fetch("/api/compte", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom: name, telephone }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "Enregistrement impossible.");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("Enregistrement impossible. Vérifiez votre réseau.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-3">
      <Input label="Nom" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
      <Input
        label="Téléphone"
        value={telephone}
        onChange={(event) => setTelephone(event.target.value)}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
      />
      <Input label="E-mail" value={email} disabled hint="L'e-mail de connexion ne peut pas être modifié ici." />
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {saved ? (
        <Alert tone="success">
          <Check className="mr-1 inline h-4 w-4" /> Informations enregistrées.
        </Alert>
      ) : null}
      <Button type="submit" variant="outline" loading={pending} icon={<Save className="h-4 w-4" />}>
        Enregistrer
      </Button>
    </form>
  );
}
