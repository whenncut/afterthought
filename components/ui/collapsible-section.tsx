"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/format";

export function CollapsibleSection({
  title,
  count,
  action,
  defaultOpen = true,
  children,
  className,
}: {
  title: string;
  count?: number;
  action?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <section className={cn("border-b border-border last:border-b-0", className)}>
      <div className="flex items-center justify-between gap-2 px-5 py-3">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((prev) => !prev)}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-[6px] py-0.5 text-left transition-colors hover:text-ink"
        >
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
          <span className="text-[13.5px] font-medium text-ink">{title}</span>
          {typeof count === "number" ? (
            <span className="rounded-full bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium text-ink-muted tabular-nums">
              {count}
            </span>
          ) : null}
        </button>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {open ? (
        <div id={contentId} className="px-5 pb-5">
          {children}
        </div>
      ) : null}
    </section>
  );
}
