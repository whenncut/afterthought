"use client";

import Link from "next/link";
import { Eye, RotateCcw, Trash2 } from "lucide-react";
import type { SlideDetail } from "@/lib/types/api";
import { formatDate, slideImageUrl } from "@/lib/utils/format";
import { AuthImage } from "@/components/ui/auth-image";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu } from "@/components/ui/dropdown-menu";

export function SlideCard({
  boardId,
  slide,
  retrying,
  onOpen,
  onRetry,
  onDelete,
}: {
  boardId: string;
  slide: SlideDetail;
  retrying: boolean;
  onOpen: (slideId: string) => void;
  onRetry: (slide: SlideDetail) => void;
  onDelete: (slide: SlideDetail) => void;
}) {
  const imageSrc = slide.imageUrl || slideImageUrl(boardId, slide.id);
  const href = `/boards/${boardId}/slides/${slide.id}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-[10px] border border-border bg-surface transition-colors hover:border-border-strong">
      <Link
        href={href}
        className="relative block aspect-[4/3] w-full overflow-hidden border-b border-border bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
        aria-label={`Open slide ${slide.position}`}
      >
        <AuthImage
          src={imageSrc}
          alt={`Whiteboard slide ${slide.position}`}
          containerClassName="h-full w-full"
          className="h-full w-full object-cover"
        />
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={href}
              className="block text-[14.5px] font-medium text-ink transition-colors hover:text-accent"
            >
              Slide {slide.position}
            </Link>
            <time
              dateTime={slide.createdAt}
              className="mt-0.5 block text-xs text-ink-muted"
            >
              Uploaded {formatDate(slide.createdAt)}
            </time>
          </div>
          <DropdownMenu
            label={`Actions for slide ${slide.position}`}
            items={[
              {
                label: "View slide",
                icon: <Eye className="h-3.5 w-3.5" aria-hidden="true" />,
                onSelect: () => onOpen(slide.id),
              },
              ...(slide.processingStatus === "failed"
                ? [
                    {
                      label: retrying ? "Retrying…" : "Retry transcription",
                      icon: (
                        <RotateCcw
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      ),
                      disabled: retrying,
                      onSelect: () => onRetry(slide),
                    },
                  ]
                : []),
              {
                label: "Delete slide",
                icon: <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />,
                destructive: true,
                onSelect: () => onDelete(slide),
              },
            ]}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <StatusBadge status={slide.processingStatus} />
          {slide.processingStatus === "failed" ? (
            <Button
              size="sm"
              variant="secondary"
              loading={retrying}
              onClick={() => onRetry(slide)}
            >
              {!retrying ? (
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
              ) : null}
              Retry
            </Button>
          ) : null}
        </div>

        {slide.processingStatus === "failed" && slide.processingError ? (
          <p className="rounded-[6px] border border-danger-border bg-danger-soft px-2.5 py-2 text-xs leading-relaxed text-danger">
            {slide.processingError}
          </p>
        ) : null}

        {slide.processingStatus === "completed" &&
        slide.transcript?.understandingBrief ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-ink-secondary">
            {slide.transcript.understandingBrief}
          </p>
        ) : null}
      </div>
    </article>
  );
}
