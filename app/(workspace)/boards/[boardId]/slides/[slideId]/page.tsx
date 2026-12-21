import { Suspense } from "react";
import type { Metadata } from "next";
import { SlideDetailView } from "@/components/slides/slide-detail-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Slide Detail",
};

async function SlideContent({
  params,
}: {
  params: Promise<{ boardId: string; slideId: string }>;
}) {
  const { boardId, slideId } = await params;
  return <SlideDetailView boardId={boardId} slideId={slideId} />;
}

export default function SlideDetailPage({
  params,
}: {
  params: Promise<{ boardId: string; slideId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col">
          <div className="flex h-14 items-center border-b border-border bg-surface px-5">
            <Skeleton className="h-4 w-56" />
          </div>
          <div className="grid flex-1 grid-cols-1 lg:grid-cols-2">
            <Skeleton className="min-h-[360px] w-full rounded-none" />
            <div className="space-y-4 bg-surface p-6">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      }
    >
      <SlideContent params={params} />
    </Suspense>
  );
}
