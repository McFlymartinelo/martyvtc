import { redirect } from "next/navigation";

// L'ancienne liste des réservations est remplacée par « Courses ».
export default function AdminReservationsPage() {
  redirect("/admin/courses");
}
