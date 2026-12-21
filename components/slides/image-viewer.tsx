"use client";

import { useEffect, useRef, useState } from "react";
import {
  ImageOff,
  Maximize2,
  Minimize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils/format";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;

export function ImageViewer({
  src,
  alt,
  metaLabel,
}: {
  src: string;
  alt: string;
  metaLabel?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);

  const isLoaded = loadedSrc === src;
  const hasError = errorSrc === src;
  const isFit = Math.abs(zoom - 1) < 0.001;

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, []);

  const handleZoomIn = () =>
    setZoom((prev) => Math.min(MAX_ZOOM, Math.round((prev + ZOOM_STEP) * 100) / 100));
  const handleZoomOut = () =>
    setZoom((prev) => Math.max(MIN_ZOOM, Math.round((prev - ZOOM_STEP) * 100) / 100));
  const handleFit = () => setZoom(1);

  const handleToggleFullscreen = async () => {
    const element = containerRef.current;
    if (!element) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (element.requestFullscreen) {
        await element.requestFullscreen();
      }
    } catch {
      // Ignore browsers that block fullscreen programmatically.
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex h-full min-h-[360px] flex-col overflow-hidden bg-surface-muted/75",
        isFullscreen && "fixed inset-0 z-50 bg-canvas",
      )}
    >
      {/* Toolbar */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-3.5">
        <span className="truncate text-xs text-ink-muted">
          {metaLabel || "Original photograph"}
        </span>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM || hasError}
            aria-label="Zoom out"
            title="Zoom out"
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span
            aria-live="polite"
            className="min-w-[44px] text-center text-xs font-medium text-ink-secondary tabular-nums"
          >
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM || hasError}
            aria-label="Zoom in"
            title="Zoom in"
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />

          <button
            type="button"
            onClick={handleFit}
            disabled={isFit || hasError}
            title="Fit to screen"
            className="inline-flex h-7 items-center gap-1 rounded-[6px] px-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Fit</span>
          </button>
          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            disabled={hasError}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative flex flex-1 overflow-auto p-4 md:p-6">
        {hasError ? (
          <div className="m-auto flex flex-col items-center justify-center gap-2 text-center text-ink-muted">
            <ImageOff className="h-6 w-6" aria-hidden="true" />
            <p className="text-sm font-medium text-ink">
              Original image unavailable
            </p>
            <p className="max-w-xs text-xs text-ink-secondary">
              The image could not be loaded from storage. Try refreshing the
              page.
            </p>
          </div>
        ) : (
          <div className="m-auto flex min-h-full min-w-full items-center justify-center">
            {!isLoaded ? (
              <div
                aria-hidden="true"
                className="h-72 w-full max-w-lg animate-pulse rounded-[8px] border border-border bg-surface"
              />
            ) : null}
            {/* Authenticated route served with private, no-store headers. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              onLoad={() => setLoadedSrc(src)}
              onError={() => setErrorSrc(src)}
              className={cn(
                "rounded-[6px] border border-border bg-surface object-contain transition-opacity duration-200",
                isLoaded ? "opacity-100" : "hidden opacity-0",
              )}
              style={
                isFit
                  ? {
                      maxWidth: "100%",
                      maxHeight: isFullscreen
                        ? "calc(100vh - 92px)"
                        : "calc(100vh - 180px)",
                      width: "auto",
                      height: "auto",
                    }
                  : {
                      width: `${zoom * 100}%`,
                      maxWidth: "none",
                      height: "auto",
                    }
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
