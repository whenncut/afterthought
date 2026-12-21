import { cn } from "@/lib/utils/format";

export function BrandMark({
  className,
  showWordmark = true,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] border border-ink bg-ink text-white"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="2"
            y="2.75"
            width="12"
            height="8.5"
            rx="1.25"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M4.75 7.25C6 6 7 8.25 8.5 6.75C9.5 5.75 10.5 6.75 11.25 6.25"
            stroke="#D4D4CE"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <path
            d="M5.5 13.25H10.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showWordmark ? (
        <span className="text-[15px] font-medium tracking-[-0.02em] text-ink">
          Whiteboard
        </span>
      ) : null}
    </span>
  );
}
