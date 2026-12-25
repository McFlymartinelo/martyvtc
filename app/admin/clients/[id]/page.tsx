import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClientFicheView } from "@/components/admin/bureau/ClientFicheView";
import { chargerClientsMini } from "@/lib/admin-courses";
import { chargerFicheClient } from "@/lib/clients";

export const metadata: Metadata = { title: "Client" };
export const dynamic = "force-dynamic";

export default async function ClientPage({ params }: { params: { id: string } }) {
  const [c, clients] = await Promise.all([chargerFicheClient(params.id), chargerClientsMini()]);
  if (!c) notFound();
  return <ClientFicheView c={c} clients={clients} />;
}
