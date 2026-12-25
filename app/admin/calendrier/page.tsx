import type { Metadata } from "next";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { AvailabilityManager } from "@/components/admin/AvailabilityManager";

export const metadata: Metadata = { title: "Calendrier admin" };
export const dynamic = "force-dynamic";

export default function AdminCalendrierPage() {
  return (
    <>
      <PageHead title={<>Créneaux <i>ouverts</i></>} />
    <div className="b-page">
      <div className="max-w-2xl">
        <p className="eyebrow">Admin</p>
        <h1 className="display-title mt-2">Calendrier</h1>
        <p className="mt-2 text-sm muted">
          Ouvrez ou fermez des journées et des plages horaires. Les créneaux déjà réservés ne peuvent pas être
          supprimés.
        </p>
      </div>
      <div className="mt-6">
        <AvailabilityManager />
      </div>
    </div>
    </>
  );
}
