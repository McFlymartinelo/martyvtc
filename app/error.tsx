"use client";

import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/src/aura/react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="maitre flex min-h-svh items-center justify-center px-5">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-danger/10 text-danger">
          <TriangleAlert className="h-6 w-6" aria-hidden />
        </span>
        <p className="eyebrow mt-6 justify-center">Erreur</p>
        <h1 className="display-sub mt-2">Quelque chose a mal tourné.</h1>
        <p className="mt-3 text-sm leading-relaxed muted">
          L&apos;incident a été enregistré. Vous pouvez réessayer ; si le problème persiste, contactez-moi
          directement.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button onClick={reset} icon={<RotateCcw className="h-4 w-4" />}>
            Réessayer
          </Button>
          <a href="/contact" className="aura-btn aura-btn--outline">
            Me contacter
          </a>
        </div>
      </div>
    </div>
  );
}
