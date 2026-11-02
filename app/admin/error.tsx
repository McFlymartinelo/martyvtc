"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/src/aura/react";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-[22px] border border-danger/30 bg-surface p-6 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-danger/10 text-danger">
        <TriangleAlert className="h-5 w-5" aria-hidden />
      </span>
      <h1 className="mt-4 font-display text-2xl font-semibold tracking-[-0.03em]">Impossible de charger cette page.</h1>
      <p className="mt-2 text-sm muted">
        Vérifiez la connexion à la base de données, puis réessayez.
      </p>
      <Button className="mt-5" onClick={reset} icon={<RotateCcw className="h-4 w-4" />}>
        Réessayer
      </Button>
    </div>
  );
}
