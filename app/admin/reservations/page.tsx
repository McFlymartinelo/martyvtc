import type { Metadata } from "next";
import { ReservationTable } from "@/components/admin/ReservationTable";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { toutesLesReservations } from "@/lib/reservations";

export const metadata: Metadata = { title: "Réservations" };
export const dynamic = "force-dynamic";

export default async function AdminReservationsPage() {
  const reservations = await toutesLesReservations();

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="display-title mt-2">Réservations</h1>
          <p className="mt-2 text-sm muted">Confirmez, terminez ou annulez les courses.</p>
        </div>
        <ButtonLink href="/admin/calendrier" variant="outline" size="sm">
          Ouvrir des créneaux
        </ButtonLink>
      </div>

      <div className="mt-6">
        <ReservationTable
          reservations={reservations.map((reservation) => ({
            id: reservation.id,
            depart: reservation.depart,
            arrivee: reservation.arrivee,
            dateHeure: reservation.dateHeure.toISOString(),
            nombrePassagers: reservation.nombrePassagers,
            statut: reservation.statut,
            typeCourse: reservation.typeCourse,
            numeroVol: reservation.numeroVol,
            terminal: reservation.terminal,
            heureAtterrissage: reservation.heureAtterrissage,
            attenteApresVol: reservation.attenteApresVol,
            siegeEnfant: reservation.siegeEnfant,
            heuresDisposition: reservation.heuresDisposition,
            pourAutrui: reservation.pourAutrui,
            passagerNom: reservation.passagerNom,
            passagerTelephone: reservation.passagerTelephone,
            commentaire: reservation.commentaire,
            montantEstime: reservation.montantEstime,
            createdAt: reservation.createdAt.toISOString(),
            user: reservation.user,
            paiements: reservation.paiements.map((paiement) => ({
              montant: paiement.montant,
              statut: paiement.statut,
            })),
          }))}
        />
      </div>
    </div>
  );
}
