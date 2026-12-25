export default function AdminLoading() {
  return (
    <div className="b-page" aria-busy="true" aria-live="polite">
      <p className="b-muted" style={{ fontStyle: "italic" }}>
        Chargement…
      </p>
    </div>
  );
}
