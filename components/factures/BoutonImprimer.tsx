"use client";

export function BoutonImprimer({ label = "Imprimer ou enregistrer en PDF" }: { label?: string }) {
  return (
    <button type="button" className="b-btn line sm" onClick={() => window.print()}>
      {label}
    </button>
  );
}
