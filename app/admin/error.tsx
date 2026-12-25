"use client";

import { useEffect } from "react";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="b-page">
      <section className="b-card" role="alert">
        <div className="b-card-b" style={{ textAlign: "center", padding: "40px 24px" }}>
          <h1 style={{ fontSize: 28, fontWeight: 500, margin: 0 }}>Impossible de charger cette page.</h1>
          <p className="b-muted" style={{ marginTop: 10 }}>
            Vérifiez la connexion à la base de données, puis réessayez.
          </p>
          <button type="button" className="b-btn" style={{ marginTop: 20 }} onClick={reset}>
            Réessayer
          </button>
        </div>
      </section>
    </div>
  );
}
