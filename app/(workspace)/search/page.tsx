import { Suspense } from "react";
import type { Metadata } from "next";
import { SearchView } from "@/components/search/search-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Search",
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[960px] px-5 py-7 md:px-10 md:py-10">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="mt-6 h-12 w-full rounded-[10px]" />
        </div>
      }
    >
      <SearchView />
    </Suspense>
  );
}
