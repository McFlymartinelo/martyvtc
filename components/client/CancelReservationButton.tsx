"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarX2 } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button, Sheet } from "@/src/aura/react";

export function CancelReservationButton({
  id,
  dateLabel,
  route,
  size = "sm",
}: {
  id: string;
  dateLabel: string;
  route: string;
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  const cancel = async () => {
    setPending(true);
    setError(undefined);
    try {
      const response = await fetch(`/api/reservations/${id}`, { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "Annulation impossible.");
        return;
      }

      setOpen(false);
      router.refresh();
    } catch {
      setError("Annulation impossible. Vérifiez votre réseau.");
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <Button variant="ghost" size={size} onClick={() => setOpen(true)}>
        Annuler
      </Button>

      <Sheet
        open={open}
        onClose={() => {
          setOpen(false);
          setError(undefined);
        }}
        title="Annuler ce trajet ?"
        description={`${route} · ${dateLabel}`}
        footer={
          <div className="grid gap-2">
            <Button variant="danger" loading={pending} onClick={() => void cancel()} icon={<CalendarX2 className="h-4 w-4" />}>
              Confirmer l&apos;annulation
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Garder le trajet
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-relaxed muted">
          L&apos;annulation est gratuite jusqu&apos;à 4 h avant la prise en charge. L&apos;acompte déjà réglé est
          remboursé selon les conditions des CGV ; contactez-moi si vous avez un doute.
        </p>
        {error ? <Alert tone="danger" className="mt-4">{error}</Alert> : null}
      </Sheet>
    </>
  );
}
