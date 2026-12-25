import type { Metadata } from "next";
import { CarteView } from "@/components/admin/bureau/CarteView";
import { chargerClientsMini } from "@/lib/admin-courses";

export const metadata: Metadata = { title: "Carte & tarif" };
export const dynamic = "force-dynamic";

export default async function CartePage({ searchParams }: { searchParams: { de?: string; a?: string; le?: string } }) {
  const clients = await chargerClientsMini();
  const le = searchParams.le && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(searchParams.le) ? searchParams.le : undefined;
  return <CarteView clients={clients} initial={{ de: searchParams.de?.slice(0, 300), a: searchParams.a?.slice(0, 300), le }} />;
}
