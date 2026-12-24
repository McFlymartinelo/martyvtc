"use client";

import { useRef, useState } from "react";

export type Fichier = { id: string; nom: string; type: string };

/** Dépôt d'une photo ou d'un PDF, envoyé dès la sélection ; on garde seulement son identifiant. */
export function JustificatifField({
  id,
  label = "Justificatif",
  value,
  onChange,
}: {
  id: string;
  label?: string;
  value: Fichier | null;
  onChange: (f: Fichier | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [envoi, setEnvoi] = useState(false);
  const [error, setError] = useState<string>();

  const deposer = async (file: File | undefined) => {
    if (!file) return;
    setError(undefined);
    setEnvoi(true);
    try {
      const body = new FormData();
      body.append("fichier", file);
      const res = await fetch("/admin/justificatifs", { method: "POST", body });
      const json = (await res.json().catch(() => ({}))) as Partial<Fichier> & { error?: string };
      if (!res.ok || !json.id) throw new Error(json.error ?? "Envoi impossible.");
      onChange({ id: json.id, nom: json.nom ?? file.name, type: json.type ?? file.type });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Envoi impossible.");
    } finally {
      setEnvoi(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="b-f">
      <label htmlFor={id}>{label}</label>
      {value ? (
        <div className="b-fichier">
          {value.type.startsWith("image/") && value.type !== "image/heic" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/admin/justificatifs/${value.id}`} alt="" />
          ) : (
            <span className="b-fichier-ico" aria-hidden>
              {value.type === "application/pdf" ? "PDF" : "IMG"}
            </span>
          )}
          <a href={`/admin/justificatifs/${value.id}`} target="_blank" rel="noreferrer">
            {value.nom}
          </a>
          <button type="button" className="b-btn ghost sm" onClick={() => onChange(null)}>
            Retirer
          </button>
        </div>
      ) : (
        <input
          id={id}
          ref={input}
          type="file"
          accept="image/*,application/pdf"
          disabled={envoi}
          onChange={(e) => deposer(e.target.files?.[0])}
          style={{ paddingTop: 7 }}
        />
      )}
      {envoi ? <span className="hint">Envoi…</span> : <span className="hint">Photo du ticket ou PDF, 6 Mo au plus.</span>}
      {error ? (
        <span className="b-error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
