import { NextResponse } from "next/server";
import { estAdmin } from "@/lib/admin-guard";
import { chargerClients } from "@/lib/clients";
import { ymdInZone } from "@/lib/dates";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await estAdmin())) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  const clients = await chargerClients();
  const cell = (v: string | number | null) => {
    const s = v == null ? "" : String(v);
    // neutralise les formules (=, +, -, @) sans abîmer un numéro de téléphone (+33…)
    const formule = /^[=+\-@]/.test(s) && !/^\+[\d\s.]+$/.test(s);
    return `"${(formule ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const euros = (c: number) => (c / 100).toFixed(2).replace(".", ",");
  const lignes = [
    ["Nom", "Société", "Type", "Téléphone", "E-mail", "Étiquettes", "Courses", "CA TTC", "Reste dû", "Dernière course", "Client depuis"],
    ...clients.map((c) => [
      c.name,
      c.societe,
      c.societe ? "Professionnel" : "Particulier",
      c.telephone,
      c.email,
      c.etiquettes.join(", "),
      c.stats.courses,
      euros(c.stats.ca),
      euros(c.stats.du),
      c.stats.derniere ? ymdInZone(new Date(c.stats.derniere)) : "",
      ymdInZone(new Date(c.createdAt)),
    ]),
  ];
  return new NextResponse("\uFEFF" + lignes.map((l) => l.map(cell).join(";")).join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="clients.csv"',
      "Cache-Control": "no-store",
    },
  });
}
