"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/format";

export function CollapsibleSection({
  title,
  count,
  badge,
  defaultOpen = true,
  children,
  className,
}: {
  title: string;
  count?: number;
  badge?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <section className={cn("border-b border-border last:border-b-0", className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-surface-muted/60"
      >
        <div className="flex min-w-0 items-center gap-2">
          {open ? (
            <ChevronDown
              className="h-4 w-4 shrink-0 text-ink-muted"
              aria-hidden="true"
            />
          ) : (
            <ChevronRight
              className="h-4 w-4 shrink-0 text-ink-muted"
              aria-hidden="true"
            />
          )}
          <span className="text-sm font-medium text-ink">{title}</span>
          {typeof count === "number" ? (
            <span className="text-xs text-ink-muted">{count}</span>
          ) : null}
        </div>
        {badge ? <div className="shrink-0">{badge}</div> : null}
      </button>
      {open ? (
        <div id={contentId} className="px-5 pb-5">
          {children}
        </div>
      ) : null}
    </section>
  );
}
