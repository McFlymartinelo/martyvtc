import { Skeleton } from "@/src/aura/react";

export default function PublicLoading() {
  return (
    <div className="site-wrap py-12 sm:py-16">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-4 h-16 w-3/4 max-w-2xl" />
      <Skeleton className="mt-4 h-4 w-full max-w-xl" />
      <div className="mt-10 grid gap-3 md:grid-cols-3">
        <Skeleton className="h-40 rounded-[22px]" />
        <Skeleton className="h-40 rounded-[22px]" />
        <Skeleton className="h-40 rounded-[22px]" />
      </div>
    </div>
  );
}
