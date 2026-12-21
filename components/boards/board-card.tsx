"use client";

import Link from "next/link";
import { ArrowUpRight, Image as ImageIcon, Trash2 } from "lucide-react";
import type { BoardSummary } from "@/lib/types/api";
import { formatRelativeDate, formatSlideCount } from "@/lib/utils/format";
import { AuthImage } from "@/components/ui/auth-image";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

export type BoardMeta = {
  loading: boolean;
  slideCount?: number;
  thumbnailUrl?: string | null;
  error?: boolean;
};

export function BoardCard({
  board,
  meta,
  onOpen,
  onDelete,
}: {
  board: BoardSummary;
  meta?: BoardMeta;
  onOpen: (boardId: string) => void;
  onDelete: (board: BoardSummary) => void;
}) {
  const isLoadingMeta = !meta || meta.loading;

  return (
    <article className="group flex flex-col overflow-hidden rounded-[10px] border border-border bg-surface transition-colors hover:border-border-strong">
      <Link
        href={`/boards/${board.id}`}
        className="block aspect-[16/10] w-full overflow-hidden border-b border-border bg-surface-muted/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
        aria-label={`Open board ${board.name}`}
      >
        {isLoadingMeta ? (
          <Skeleton className="h-full w-full rounded-none" />
        ) : meta.thumbnailUrl ? (
          <AuthImage
            src={meta.thumbnailUrl}
            alt={`Preview of ${board.name}`}
            containerClassName="h-full w-full"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-ink-muted">
            <ImageIcon className="h-5 w-5 opacity-70" aria-hidden="true" />
            <span className="text-xs">No slides yet</span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 items-start justify-between gap-2 p-4">
        <div className="min-w-0 flex-1">
          <Link
            href={`/boards/${board.id}`}
            className="block truncate text-[14.5px] font-medium text-ink transition-colors hover:text-accent"
          >
            {board.name}
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
            {isLoadingMeta ? (
              <Skeleton className="h-3.5 w-14" />
            ) : meta.error ? (
              <span>—</span>
            ) : (
              <span>{formatSlideCount(meta.slideCount ?? 0)}</span>
            )}
            <span aria-hidden="true">·</span>
            <time dateTime={board.updatedAt}>
              Updated {formatRelativeDate(board.updatedAt)}
            </time>
          </div>
        </div>

        <DropdownMenu
          label={`Actions for ${board.name}`}
          items={[
            {
              label: "Open board",
              icon: <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />,
              onSelect: () => onOpen(board.id),
            },
            {
              label: "Delete board",
              icon: <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />,
              destructive: true,
              onSelect: () => onDelete(board),
            },
          ]}
        />
      </div>
    </article>
  );
}
