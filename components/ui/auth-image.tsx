"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils/format";

export function AuthImage({
  src,
  alt,
  className,
  containerClassName,
  loading = "lazy",
  onLoadSuccess,
}: {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  loading?: "eager" | "lazy";
  onLoadSuccess?: () => void;
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);

  const hasError = errorSrc === src;
  const isLoaded = loadedSrc === src;

  if (hasError) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-1.5 bg-surface-muted text-ink-muted",
          containerClassName,
        )}
        role="img"
        aria-label={`${alt} (unavailable)`}
      >
        <ImageOff className="h-4 w-4" aria-hidden="true" />
        <span className="text-[11px]">Image unavailable</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-surface-muted",
        containerClassName,
      )}
    >
      {!isLoaded ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-surface-muted"
        />
      ) : null}
      {/* Native <img> loads through the authenticated /api/.../image route with session cookies. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={loading}
        onLoad={() => {
          setLoadedSrc(src);
          onLoadSuccess?.();
        }}
        onError={() => setErrorSrc(src)}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-200",
          isLoaded ? "opacity-100" : "opacity-0",
          className,
        )}
      />
    </div>
  );
}
