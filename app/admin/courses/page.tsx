import type { Metadata } from "next";
import { CoursesView } from "@/components/admin/bureau/CoursesView";
import { chargerClientsMini, chargerCourses } from "@/lib/admin-courses";

export const metadata: Metadata = { title: "Courses" };
export const dynamic = "force-dynamic";

export default async function AdminCoursesPage({ searchParams }: { searchParams: { ouvrir?: string } }) {
  const [courses, clients] = await Promise.all([chargerCourses(), chargerClientsMini()]);
  return <CoursesView courses={courses} clients={clients} ouvrir={searchParams.ouvrir} />;
}
