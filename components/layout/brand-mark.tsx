import { cn } from "@/lib/utils/format";

type BrandSize = "sm" | "md" | "lg";

const lockupHeights: Record<BrandSize, string> = {
  sm: "h-10",
  md: "h-11 sm:h-14",
  lg: "h-12 sm:h-16",
};

const markSizes: Record<BrandSize, { imgClass: string; px: number }> = {
  sm: { imgClass: "h-7 w-7 rounded-[7px]", px: 28 },
  md: { imgClass: "h-9 w-9 rounded-[8px]", px: 36 },
  lg: { imgClass: "h-10 w-10 rounded-[9px]", px: 40 },
};

export function BrandMark({
  className,
  showWordmark = true,
  size = "md",
}: {
  className?: string;
  showWordmark?: boolean;
  size?: BrandSize;
}) {
  if (!showWordmark) {
    const mark = markSizes[size];
    return (
      <span className={cn("inline-flex items-center", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/afterthought-mark.svg"
          alt="Afterthought"
          width={mark.px}
          height={mark.px}
          className={cn(
            "shrink-0 border border-border object-cover",
            mark.imgClass,
          )}
        />
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/afterthought-lockup.svg"
        alt="Afterthought"
        width={700}
        height={200}
        className={cn(
          "w-auto shrink-0 rounded-[8px] object-contain",
          lockupHeights[size],
        )}
      />
    </span>
  );
}
