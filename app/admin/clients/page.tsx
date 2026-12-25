import type { Metadata } from "next";
import { ClientsView } from "@/components/admin/bureau/ClientsView";
import { chargerClients } from "@/lib/clients";

export const metadata: Metadata = { title: "Clients" };
export const dynamic = "force-dynamic";

export default async function AdminClientsPage() {
  return <ClientsView clients={await chargerClients()} />;
}
