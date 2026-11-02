export function LegalField({ value }: { value: string }) {
  const todo = value.startsWith("[À COMPLÉTER");
  if (!todo) return <>{value}</>;
  return (
    <span
      className="rounded border border-dashed border-warn/70 bg-warn/10 px-1.5 py-0.5 text-warn"
      title="Champ à compléter avant mise en ligne"
    >
      {value}
    </span>
  );
}
