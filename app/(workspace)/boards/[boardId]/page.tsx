import { Suspense } from "react";
import type { Metadata } from "next";
import { BoardWorkspaceView } from "@/components/boards/board-workspace-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Board",
};

async function BoardContent({
  params,
}: {
  params: Promise<{ boardId: string }>;
}) {
  const { boardId } = await params;
  return <BoardWorkspaceView boardId={boardId} />;
}

export default function BoardPage({
  params,
}: {
  params: Promise<{ boardId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1280px] px-5 py-7 md:px-10 md:py-10">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="mt-4 h-7 w-56" />
          <Skeleton className="mt-8 h-64 w-full rounded-[10px]" />
        </div>
      }
    >
      <BoardContent params={params} />
    </Suspense>
  );
}
