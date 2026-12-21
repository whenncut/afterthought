"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import {
  Download,
  ImageOff,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils/format";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;

function touchDistance(t1: React.Touch, t2: React.Touch): number {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

export function ImageViewer({
  src,
  alt,
  metaLabel,
  downloadName = "whiteboard-slide",
}: {
  src: string;
  alt: string;
  metaLabel?: string;
  downloadName?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
  } | null>(null);
  const lastTapRef = useRef<number>(0);

  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);

  const isLoaded = loadedSrc === src;
  const hasError = errorSrc === src;
  const isDefaultView =
    Math.abs(zoom - 1) < 0.001 && rotation % 360 === 0 && pan.x === 0 && pan.y === 0;

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, []);

  const clampZoom = (next: number) =>
    Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(next * 100) / 100));

  const handleZoomIn = useCallback(() => {
    setZoom((prev) => clampZoom(prev + ZOOM_STEP));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => {
      const next = clampZoom(prev - ZOOM_STEP);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const handleRotate = useCallback(() => {
    setRotation((prev) => (prev + 90) % 360);
  }, []);

  const handleReset = useCallback(() => {
    setZoom(1);
    setRotation(0);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleDoubleClick = () => {
    if (hasError) return;
    if (zoom > 1.05) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } else {
      setZoom(2);
    }
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (hasError || (!event.ctrlKey && !event.metaKey)) return;
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.15 : -0.15;
    setZoom((prev) => {
      const next = clampZoom(prev + delta);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.button !== 0 || zoom <= 1 || hasError) return;
    event.preventDefault();
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    setDragging(true);
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (event: MouseEvent) => {
      if (!dragRef.current) return;
      setPan({
        x: dragRef.current.originX + (event.clientX - dragRef.current.startX),
        y: dragRef.current.originY + (event.clientY - dragRef.current.startY),
      });
    };
    const onUp = () => {
      dragRef.current = null;
      setDragging(false);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging]);

  const handleTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (hasError) return;
    if (event.touches.length === 2) {
      dragRef.current = null;
      setDragging(false);
      pinchRef.current = {
        startDist: touchDistance(event.touches[0], event.touches[1]),
        startZoom: zoom,
      };
      return;
    }
    if (event.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        lastTapRef.current = 0;
        handleDoubleClick();
        return;
      }
      lastTapRef.current = now;

      if (zoom > 1) {
        const touch = event.touches[0];
        dragRef.current = {
          startX: touch.clientX,
          startY: touch.clientY,
          originX: pan.x,
          originY: pan.y,
        };
        setDragging(true);
      }
    }
  };

  const handleTouchMove = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2 && pinchRef.current) {
      const dist = touchDistance(event.touches[0], event.touches[1]);
      if (pinchRef.current.startDist > 0) {
        const nextZoom = clampZoom(
          pinchRef.current.startZoom * (dist / pinchRef.current.startDist),
        );
        setZoom(nextZoom);
        if (nextZoom <= 1) setPan({ x: 0, y: 0 });
      }
      return;
    }
    if (event.touches.length === 1 && dragRef.current) {
      const touch = event.touches[0];
      setPan({
        x: dragRef.current.originX + (touch.clientX - dragRef.current.startX),
        y: dragRef.current.originY + (touch.clientY - dragRef.current.startY),
      });
    }
  };

  const handleTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length < 2) {
      pinchRef.current = null;
    }
    if (event.touches.length === 0) {
      dragRef.current = null;
      setDragging(false);
    }
  };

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

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      handleZoomIn();
    } else if (event.key === "-") {
      event.preventDefault();
      handleZoomOut();
    } else if (event.key === "0") {
      event.preventDefault();
      handleReset();
    } else if (event.key.toLowerCase() === "r") {
      event.preventDefault();
      handleRotate();
    }
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Original whiteboard image viewer"
      className={cn(
        "dot-grid-surface relative flex h-full min-h-[280px] flex-col overflow-hidden focus:outline-none",
        isFullscreen && "fixed inset-0 z-50",
      )}
    >
      {/* Toolbar */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border bg-surface/95 px-3 backdrop-blur-sm">
        <span className="hidden min-w-0 truncate text-xs text-ink-muted sm:block">
          {metaLabel || "Original photograph"}
        </span>
        <span className="min-w-0 truncate text-[11px] text-ink-muted sm:hidden">
          Photo
        </span>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM || hasError}
            aria-label="Zoom out (-)"
            title="Zoom out (-)"
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={hasError}
            title="Reset zoom (0)"
            className="min-w-[44px] rounded-[6px] px-1 py-1 text-center text-xs font-medium text-ink-secondary tabular-nums transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-35"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM || hasError}
            aria-label="Zoom in (+)"
            title="Zoom in (+)"
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border sm:mx-1" />

          <button
            type="button"
            onClick={handleRotate}
            disabled={hasError}
            aria-label="Rotate 90 degrees (R)"
            title="Rotate 90° (R)"
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={isDefaultView || hasError}
            aria-label="Fit to screen (0)"
            title="Fit to screen (0)"
            className="inline-flex h-7 items-center gap-1 rounded-[6px] px-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 sm:px-2"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Fit</span>
          </button>

          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border sm:mx-1" />

          <a
            href={src}
            download={downloadName}
            aria-label="Download original image"
            title="Download original image"
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            disabled={hasError}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Stage — touch-none when zoomed so 1-finger pan and 2-finger pinch work smoothly */}
      <div
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onDoubleClick={handleDoubleClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={cn(
          "relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-5 md:p-6 select-none",
          zoom > 1 ? "touch-none" : "touch-pan-y",
          zoom > 1 && (dragging ? "cursor-grabbing" : "cursor-grab"),
        )}
      >
        {hasError ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-[10px] border border-border bg-surface px-6 py-8 text-center text-ink-muted">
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
          <>
            {!isLoaded ? (
              <div
                aria-hidden="true"
                className="h-56 w-full max-w-md animate-pulse rounded-[8px] border border-border bg-surface"
              />
            ) : null}
            {/* Authenticated route served with private, no-store headers. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              draggable={false}
              onLoad={() => setLoadedSrc(src)}
              onError={() => setErrorSrc(src)}
              className={cn(
                "max-h-full max-w-full rounded-[8px] border border-border bg-surface object-contain shadow-[0_6px_28px_rgba(32,33,31,0.08)]",
                dragging
                  ? "transition-none"
                  : "transition-transform duration-150 ease-out",
                isLoaded ? "opacity-100" : "pointer-events-none fixed opacity-0",
              )}
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom}) rotate(${rotation}deg)`,
              }}
            />
          </>
        )}

        {isLoaded && !hasError ? (
          <div className="pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 rounded-full border border-border bg-surface/90 px-2.5 py-1 text-[11px] text-ink-muted opacity-80 shadow-sm backdrop-blur-sm md:block">
            {zoom > 1
              ? "Drag to pan · Double-click to fit"
              : "Double-click to zoom · R to rotate"}
          </div>
        ) : null}
      </div>
    </div>
  );
}
