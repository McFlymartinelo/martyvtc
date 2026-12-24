import { NextResponse } from "next/server";
import { estAdmin } from "@/lib/admin-guard";
import { ymdInZone } from "@/lib/dates";
import { chargerDepenses, libelleCategorie, MODES_DEPENSE, tvaDe, type ModeDepense } from "@/lib/depenses";

export const dynamic = "force-dynamic";

/** Export CSV (séparateur « ; », virgule décimale) lisible directement dans Excel. */
export async function GET(req: Request) {
  if (!(await estAdmin())) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  const annee = new URL(req.url).searchParams.get("annee");
  const depenses = await chargerDepenses(
    annee && /^\d{4}$/.test(annee) ? { date: { gte: new Date(`${annee}-01-01T00:00:00Z`), lt: new Date(`${Number(annee) + 1}-01-01T00:00:00Z`) } } : {},
  );
  const cell = (v: string | number | null) => {
    const s = v == null ? "" : String(v);
    // guillemets + neutralisation des formules (=, +, -, @) à l'ouverture dans un tableur
    return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const euros = (c: number) => (c / 100).toFixed(2).replace(".", ",");
  const lignes = [
    ["Date", "Poste", "Libellé", "Fournisseur", "TTC", "Taux TVA", "TVA", "HT", "Paiement", "Justificatif"],
    ...depenses
      .slice()
      .reverse()
      .map((d) => {
        const tva = tvaDe(d.montantCents, d.tvaPourcent);
        return [
          ymdInZone(new Date(d.date)),
          libelleCategorie(d.categorie),
          d.libelle,
          d.fournisseur,
          euros(d.montantCents),
          String(d.tvaPourcent).replace(".", ","),
          euros(tva),
          euros(d.montantCents - tva),
          MODES_DEPENSE[d.modePaiement as ModeDepense] ?? d.modePaiement,
          d.justificatif ? "oui" : "non",
        ];
      }),
  ];
  const csv = "\uFEFF" + lignes.map((l) => l.map(cell).join(";")).join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="depenses${annee ? `-${annee}` : ""}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
