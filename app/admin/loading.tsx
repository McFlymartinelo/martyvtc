import { Skeleton } from "@/src/aura/react";

export default function AdminLoading() {
  return (
    <div>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="mt-3 h-12 w-72" />
      <Skeleton className="mt-6 h-56 rounded-[22px]" />
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Skeleton className="h-24 rounded-[22px]" />
        <Skeleton className="h-24 rounded-[22px]" />
        <Skeleton className="h-24 rounded-[22px]" />
      </div>
      <Skeleton className="mt-6 h-64 rounded-[22px]" />
    </div>
  );
}
