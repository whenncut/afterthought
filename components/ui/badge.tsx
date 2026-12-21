import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import type { ProcessingStatus } from "@/lib/types/api";
import { cn } from "@/lib/utils/format";

type BadgeTone = "neutral" | "accent" | "warning" | "danger";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-ink-secondary border-border",
  accent: "bg-accent-soft text-accent border-accent-border",
  warning: "bg-warning-soft text-warning border-warning-border",
  danger: "bg-danger-soft text-danger border-danger-border",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({
  status,
  className,
}: {
  status: ProcessingStatus;
  className?: string;
}) {
  if (status === "completed") {
    return (
      <Badge tone="accent" className={className}>
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Completed
      </Badge>
    );
  }
  if (status === "pending") {
    return (
      <Badge tone="warning" className={className}>
        <Clock className="h-3 w-3" aria-hidden="true" />
        Pending
      </Badge>
    );
  }
  return (
    <Badge tone="danger" className={className}>
      <AlertCircle className="h-3 w-3" aria-hidden="true" />
      Failed
    </Badge>
  );
}
