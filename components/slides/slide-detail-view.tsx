"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  GitBranch,
  ListTree,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  ApiClientError,
  api,
  getErrorMessage,
  isUnauthorizedError,
} from "@/lib/api/client";
import type { BoardDetail, SlideDetail } from "@/lib/types/api";
import {
  cn,
  formatBytes,
  formatDateTime,
  slideImageUrl,
} from "@/lib/utils/format";
import {
  extractUnclearLines,
  hasAsciiDiagram,
  splitHighlightParts,
} from "@/lib/utils/transcript";
import { ImageViewer } from "@/components/slides/image-viewer";
import { MindmapDiagram } from "@/components/slides/mindmap-diagram";
import { MindmapOutline } from "@/components/slides/mindmap-outline";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";

type RightTab = "all" | "overview" | "transcript" | "map" | "unclear";
type MapMode = "diagram" | "outline";

function formatContentType(contentType: string): string {
  if (contentType === "image/jpeg") return "JPEG";
  if (contentType === "image/png") return "PNG";
  if (contentType === "image/webp") return "WebP";
  return contentType;
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;
  const parts = splitHighlightParts(text, trimmed);
  return (
    <>
      {parts.map((part, index) =>
        part.match ? (
          <mark
            key={index}
            className="rounded-[3px] bg-highlight px-0.5 text-ink"
          >
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

export function SlideDetailView({
  boardId,
  slideId,
}: {
  boardId: string;
  slideId: string;
}) {
  const router = useRouter();
  const toast = useToast();

  const splitContainerRef = useRef<HTMLDivElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const findInputRef = useRef<HTMLInputElement>(null);

  const [board, setBoard] = useState<BoardDetail | null>(null);
  const [slide, setSlide] = useState<SlideDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

  const [activeTab, setActiveTab] = useState<RightTab>("all");
  const [mapMode, setMapMode] = useState<MapMode>("diagram");
  const [monoOverride, setMonoOverride] = useState<boolean | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [splitPercent, setSplitPercent] = useState(54);
  const [resizing, setResizing] = useState(false);

  const handleUnauthorized = useCallback(() => {
    router.replace("/login?error=session_expired");
  }, [router]);

  const fetchData = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const { board: loadedBoard } = await api.boards.get(boardId, signal);
        if (signal?.aborted) return;
        const found = loadedBoard.slides.find((item) => item.id === slideId);
        if (!found) {
          setBoard(loadedBoard);
          setNotFound(true);
          setLoading(false);
          return;
        }
        setBoard(loadedBoard);
        setSlide(found);
        setLoading(false);
      } catch (err) {
        if (signal?.aborted) return;
        if (isUnauthorizedError(err)) {
          handleUnauthorized();
          return;
        }
        if (
          err instanceof ApiClientError &&
          (err.status === 404 || err.status === 400)
        ) {
          setNotFound(true);
        } else {
          setError(getErrorMessage(err, "Unable to load this slide."));
        }
        setLoading(false);
      }
    },
    [boardId, slideId, handleUnauthorized],
  );

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    api.boards
      .get(boardId, controller.signal)
      .then(({ board: loadedBoard }) => {
        if (cancelled || controller.signal.aborted) return;
        const found = loadedBoard.slides.find((item) => item.id === slideId);
        if (!found) {
          setBoard(loadedBoard);
          setNotFound(true);
          setLoading(false);
          return;
        }
        setBoard(loadedBoard);
        setSlide(found);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;
        if (isUnauthorizedError(err)) {
          handleUnauthorized();
          return;
        }
        if (
          err instanceof ApiClientError &&
          (err.status === 404 || err.status === 400)
        ) {
          setNotFound(true);
        } else {
          setError(getErrorMessage(err, "Unable to load this slide."));
        }
        setLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [boardId, slideId, handleUnauthorized]);

  const { prevSlide, nextSlide, slideIndex, totalSlides } = useMemo(() => {
    const slides = board?.slides ?? [];
    const index = slides.findIndex((item) => item.id === slideId);
    return {
      slideIndex: index,
      totalSlides: slides.length,
      prevSlide: index > 0 ? slides[index - 1] : null,
      nextSlide: index >= 0 && index < slides.length - 1 ? slides[index + 1] : null,
    };
  }, [board, slideId]);

  // Keyboard slide navigation (Left/Right arrows when not typing or focusing controls)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.getAttribute("role") === "separator" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "ArrowLeft" && prevSlide) {
        router.push(`/boards/${boardId}/slides/${prevSlide.id}`);
      } else if (event.key === "ArrowRight" && nextSlide) {
        router.push(`/boards/${boardId}/slides/${nextSlide.id}`);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [boardId, prevSlide, nextSlide, router]);

  // Resizable split pane drag handling
  const startResize = (event: ReactMouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    setResizing(true);
  };

  useEffect(() => {
    if (!resizing) return;
    const onMove = (event: MouseEvent) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const raw = ((event.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.max(32, Math.min(72, raw)));
    };
    const onUp = () => setResizing(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [resizing]);

  const handleRetry = async () => {
    if (!slide || retrying) return;
    setRetrying(true);
    try {
      const { slide: updated } = await api.slides.retry(boardId, slide.id);
      setSlide((prev) =>
        prev
          ? {
              ...prev,
              processingStatus: updated.processingStatus,
              transcript: updated.transcript,
              processingError: updated.processingError,
            }
          : prev,
      );
      if (updated.processingStatus === "completed") {
        toast.success("Transcription completed.");
      } else if (updated.processingStatus === "failed") {
        toast.error(
          updated.processingError || "Transcription failed. Try again.",
        );
      }
    } catch (err) {
      if (isUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }
      toast.error(getErrorMessage(err, "Unable to retry transcription."));
    } finally {
      setRetrying(false);
    }
  };

  const handleDelete = async () => {
    if (!slide) return;
    setDeleting(true);
    try {
      await api.slides.delete(boardId, slide.id);
      toast.success(`Deleted slide ${slide.position}.`);
      router.push(`/boards/${boardId}`);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }
      toast.error(getErrorMessage(err, "Unable to delete slide."));
      setDeleting(false);
    }
  };

  const handleCopyTranscript = async () => {
    const text = slide?.transcript?.transcript;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Transcription copied.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  };

  const handleFindInTranscript = (term: string) => {
    // Use the shortest meaningful core phrase if node text includes parentheses
    const cleaned = term.replace(/\s*\([^)]*\)\s*/g, " ").trim() || term;
    setFindOpen(true);
    setFindQuery(cleaned);
    if (activeTab !== "all" && activeTab !== "transcript") {
      setActiveTab("transcript");
    }
    window.setTimeout(() => {
      transcriptRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  };

  if (loading) {
    return (
      <div className="flex flex-1 flex-col lg:h-[calc(100dvh-4rem)] lg:overflow-hidden">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-5">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(380px,0.8fr)]">
          <div className="border-b border-border bg-surface-muted/60 p-8 lg:border-r lg:border-b-0">
            <Skeleton className="h-full min-h-[320px] w-full rounded-[8px]" />
          </div>
          <div className="space-y-4 bg-surface p-6">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-36 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto flex flex-1 flex-col items-center justify-center px-5 py-20 text-center">
        <h1 className="text-lg font-medium text-ink">Slide not found</h1>
        <p className="mt-1.5 max-w-sm text-sm text-ink-secondary">
          This slide doesn&apos;t exist or may have been deleted.
        </p>
        <Link href={board ? `/boards/${board.id}` : "/board"} className="mt-5">
          <Button variant="secondary">
            {board ? `Back to ${board.name}` : "Back to My Boards"}
          </Button>
        </Link>
      </div>
    );
  }

  if (error || !board || !slide) {
    return (
      <div className="mx-auto flex w-full max-w-[960px] flex-1 flex-col px-5 py-10">
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-[10px] border border-border bg-surface px-6 py-14 text-center"
        >
          <AlertCircle className="h-6 w-6 text-danger" aria-hidden="true" />
          <h1 className="mt-3 text-base font-medium text-ink">
            Couldn&apos;t load slide
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
            {error || "An unexpected error occurred."}
          </p>
          <div className="mt-5 flex items-center gap-2">
            <Link href={`/boards/${boardId}`}>
              <Button variant="ghost">Back to board</Button>
            </Link>
            <Button variant="secondary" onClick={() => void fetchData()}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const imageSrc = slide.imageUrl || slideImageUrl(boardId, slide.id);
  const transcript = slide.transcript;
  const unclearLines = extractUnclearLines(transcript);
  const metaLabel = `${formatContentType(slide.imageContentType)} · ${formatBytes(slide.imageSizeBytes)} · ${formatDateTime(slide.createdAt)}`;
  const detectedAscii = transcript?.transcript
    ? hasAsciiDiagram(transcript.transcript)
    : false;
  const useMono = monoOverride ?? detectedAscii;
  const nodeCount = transcript?.mindmap.nodes.length ?? 0;
  const connectionCount = transcript?.mindmap.connections.length ?? 0;

  const matchCount = (() => {
    const q = findQuery.trim().toLowerCase();
    if (!q || !transcript) return 0;
    const haystack = [
      transcript.understandingBrief,
      transcript.transcript,
      ...transcript.mindmap.nodes.map((n) => n.text),
      ...transcript.mindmap.connections.map((c) => c.label),
    ]
      .join("\n")
      .toLowerCase();
    let count = 0;
    let pos = 0;
    while (true) {
      const idx = haystack.indexOf(q, pos);
      if (idx === -1) break;
      count++;
      pos = idx + q.length;
    }
    return count;
  })();

  const showSection = (section: Exclude<RightTab, "all">) =>
    activeTab === "all" || activeTab === section;

  const tabs: Array<{
    id: RightTab;
    label: string;
    count?: number;
  }> = [
    { id: "all", label: "All" },
    { id: "overview", label: "Overview" },
    { id: "transcript", label: "Transcript" },
    { id: "map", label: "Map", count: nodeCount > 0 ? nodeCount : undefined },
    {
      id: "unclear",
      label: "Unclear",
      count: unclearLines.length > 0 ? unclearLines.length : undefined,
    },
  ];

  const ext =
    slide.imageContentType === "image/png"
      ? "png"
      : slide.imageContentType === "image/webp"
        ? "webp"
        : "jpg";

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:h-[calc(100dvh-4rem)] lg:overflow-hidden">
      {/* Compact top navigation bar */}
      <header className="flex min-h-[56px] shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-border bg-surface px-4 py-2 md:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href={`/boards/${board.id}`}
            aria-label={`Back to ${board.name}`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-border text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <div className="flex min-w-0 items-center gap-1.5 text-sm">
            <Link
              href={`/boards/${board.id}`}
              className="hidden truncate text-ink-secondary transition-colors hover:text-ink sm:inline"
            >
              {board.name}
            </Link>
            <ChevronRight
              className="hidden h-3.5 w-3.5 shrink-0 text-ink-muted sm:inline"
              aria-hidden="true"
            />
            <h1 className="truncate font-medium text-ink">
              Slide {slide.position}
            </h1>
            <StatusBadge status={slide.processingStatus} className="ml-1" />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Prev / Next slide stepper */}
          {totalSlides > 1 ? (
            <div className="flex items-center rounded-[7px] border border-border bg-canvas p-0.5">
              {prevSlide ? (
                <Link
                  href={`/boards/${board.id}/slides/${prevSlide.id}`}
                  aria-label="Previous slide"
                  title="Previous slide (←)"
                  className="flex h-6.5 w-6.5 items-center justify-center rounded-[5px] text-ink-secondary transition-colors hover:bg-surface hover:text-ink"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <span className="flex h-6.5 w-6.5 items-center justify-center text-ink-muted/40">
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
              <span className="px-1.5 text-[11px] font-medium text-ink-secondary tabular-nums sm:px-2 sm:text-xs">
                {slideIndex + 1}/{totalSlides}
              </span>
              {nextSlide ? (
                <Link
                  href={`/boards/${board.id}/slides/${nextSlide.id}`}
                  aria-label="Next slide"
                  title="Next slide (→)"
                  className="flex h-6.5 w-6.5 items-center justify-center rounded-[5px] text-ink-secondary transition-colors hover:bg-surface hover:text-ink"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <span className="flex h-6.5 w-6.5 items-center justify-center text-ink-muted/40">
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
            </div>
          ) : null}

          {slide.processingStatus === "failed" ? (
            <Button
              size="sm"
              variant="secondary"
              loading={retrying}
              onClick={() => void handleRetry()}
            >
              {!retrying ? (
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              ) : null}
              Retry
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="dangerOutline"
            onClick={() => setDeleteOpen(true)}
            disabled={retrying}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Delete</span>
          </Button>
        </div>
      </header>

      {/* Split-screen body with draggable divider on desktop */}
      <div
        ref={splitContainerRef}
        style={{ "--wb-split-left": `${splitPercent}%` } as CSSProperties}
        className="flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden"
      >
        {/* Left: Original photograph pinned strictly to viewport height */}
        <div className="h-[320px] shrink-0 border-b border-border sm:h-[400px] lg:h-full lg:min-h-0 lg:w-[var(--wb-split-left)] lg:flex-none lg:border-b-0">
          <ImageViewer
            src={imageSrc}
            alt={`Original whiteboard photograph for Slide ${slide.position} in ${board.name}`}
            metaLabel={metaLabel}
            downloadName={`${board.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-slide-${slide.position}.${ext}`}
          />
        </div>

        {/* Draggable split divider (desktop only) */}
        <div
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label="Resize image and knowledge panels"
          aria-valuemin={32}
          aria-valuemax={72}
          aria-valuenow={Math.round(splitPercent)}
          title="Drag to resize · Double-click to reset"
          onMouseDown={startResize}
          onDoubleClick={() => setSplitPercent(54)}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              setSplitPercent((prev) => Math.max(32, prev - 3));
            } else if (event.key === "ArrowRight") {
              event.preventDefault();
              setSplitPercent((prev) => Math.min(72, prev + 3));
            } else if (event.key === "Home" || event.key === "Enter") {
              event.preventDefault();
              setSplitPercent(54);
            }
          }}
          className={cn(
            "group relative hidden w-[5px] shrink-0 cursor-col-resize items-center justify-center border-x border-border bg-canvas transition-colors hover:bg-surface-muted lg:flex",
            resizing && "bg-border-strong",
          )}
        >
          <span
            aria-hidden="true"
            className="h-8 w-[2px] rounded-full bg-border-strong transition-colors group-hover:bg-ink-muted"
          />
        </div>

        {/* Right: Structured read-only AI output */}
        <aside
          aria-label="Extracted whiteboard knowledge"
          className="flex min-h-0 flex-1 flex-col bg-surface lg:h-full lg:overflow-hidden"
        >
          {/* Sticky Tab Bar + In-slide Find */}
          <div className="shrink-0 border-b border-border bg-surface px-4 py-2">
            <div className="flex items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Slide sections"
                className="flex min-w-0 items-center gap-0.5 overflow-x-auto"
              >
                {tabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
                        active
                          ? "bg-accent-soft text-ink"
                          : "text-ink-muted hover:bg-surface-muted/70 hover:text-ink",
                      )}
                    >
                      <span>{tab.label}</span>
                      {typeof tab.count === "number" ? (
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.2 text-[10.5px] tabular-nums",
                            tab.id === "unclear"
                              ? "bg-warning-soft text-warning"
                              : "bg-surface text-ink-muted",
                          )}
                        >
                          {tab.count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setFindOpen((prev) => {
                    const next = !prev;
                    if (next) {
                      window.setTimeout(() => findInputRef.current?.focus(), 0);
                    } else {
                      setFindQuery("");
                    }
                    return next;
                  });
                }}
                aria-label={findOpen ? "Close find bar" : "Find in slide"}
                aria-pressed={findOpen}
                title="Find in slide"
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] transition-colors",
                  findOpen
                    ? "bg-accent-soft text-ink"
                    : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                )}
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {findOpen ? (
              <div className="mt-2 flex items-center gap-2">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <input
                    ref={findInputRef}
                    type="search"
                    value={findQuery}
                    onChange={(event) => setFindQuery(event.target.value)}
                    placeholder="Highlight text in this slide..."
                    className="h-8 w-full rounded-[6px] border border-border-strong bg-canvas pr-8 pl-8 text-xs text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                  />
                  {findQuery ? (
                    <button
                      type="button"
                      onClick={() => setFindQuery("")}
                      aria-label="Clear filter"
                      className="absolute top-1/2 right-1.5 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-ink-muted hover:text-ink"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                {findQuery.trim() ? (
                  <span className="shrink-0 text-[11px] text-ink-muted tabular-nums">
                    {matchCount} {matchCount === 1 ? "match" : "matches"}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Independently scrollable right panel body */}
          <div className="min-h-0 flex-1 overflow-y-auto">
            {slide.processingStatus === "failed" ? (
              <div
                role="alert"
                className="m-5 flex flex-col gap-3 rounded-[8px] border border-danger-border bg-danger-soft p-4 text-sm text-danger"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-medium">Transcription failed</p>
                    <p className="text-xs leading-relaxed">
                      {slide.processingError ||
                        "AI transcription failed. Check your Gemini API key and try again."}
                    </p>
                  </div>
                </div>
                <div>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={retrying}
                    onClick={() => void handleRetry()}
                  >
                    {!retrying ? (
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    ) : null}
                    Retry transcription
                  </Button>
                </div>
              </div>
            ) : null}

            {slide.processingStatus === "pending" && !transcript ? (
              <div className="m-5 rounded-[8px] border border-warning-border bg-warning-soft p-4 text-sm text-warning">
                <p className="font-medium">Processing pending</p>
                <p className="mt-1 text-xs leading-relaxed">
                  This slide does not have a completed transcription yet.
                </p>
              </div>
            ) : null}

            {showSection("overview") ? (
              <CollapsibleSection title="Overview" defaultOpen>
                {transcript?.understandingBrief ? (
                  <div className="space-y-4">
                    <p className="text-[14px] leading-relaxed text-ink">
                      <HighlightedText
                        text={transcript.understandingBrief}
                        query={findQuery}
                      />
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("map");
                          setMapMode("diagram");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-canvas px-2.5 py-1 text-xs text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
                      >
                        <GitBranch className="h-3 w-3" aria-hidden="true" />
                        <span className="font-medium text-ink tabular-nums">
                          {nodeCount}
                        </span>
                        <span>{nodeCount === 1 ? "idea" : "ideas"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("map");
                          setMapMode("diagram");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-canvas px-2.5 py-1 text-xs text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
                      >
                        <span className="font-medium text-ink tabular-nums">
                          {connectionCount}
                        </span>
                        <span>
                          {connectionCount === 1 ? "link" : "links"}
                        </span>
                      </button>
                      {unclearLines.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setActiveTab("unclear")}
                          className="inline-flex items-center gap-1.5 rounded-[6px] border border-warning-border bg-warning-soft px-2.5 py-1 text-xs text-warning transition-colors hover:opacity-90"
                        >
                          <span className="font-medium tabular-nums">
                            {unclearLines.length}
                          </span>
                          <span>unclear</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-ink-muted">
                    No overview is available for this slide yet.
                  </p>
                )}
              </CollapsibleSection>
            ) : null}

            {showSection("transcript") ? (
              <div ref={transcriptRef}>
                <CollapsibleSection
                  title="Transcription"
                  defaultOpen
                  action={
                    transcript?.transcript ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setMonoOverride(!useMono)}
                          title="Toggle monospace diagram alignment"
                          className={cn(
                            "inline-flex h-6 items-center rounded-[5px] border px-2 text-[11px] font-medium transition-colors",
                            useMono
                              ? "border-accent-border bg-accent-soft text-ink"
                              : "border-border bg-surface text-ink-muted hover:text-ink",
                          )}
                        >
                          {useMono ? "Mono" : "Sans"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopyTranscript()}
                          className="inline-flex h-6 items-center gap-1 rounded-[5px] border border-border bg-surface px-2 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
                        >
                          {copied ? (
                            <Check className="h-3 w-3 text-ink" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3 w-3" aria-hidden="true" />
                          )}
                          {copied ? "Copied" : "Copy"}
                        </button>
                      </div>
                    ) : null
                  }
                >
                  {transcript?.transcript ? (
                    <pre
                      className={cn(
                        "overflow-x-auto whitespace-pre-wrap rounded-[8px] border border-border bg-canvas p-4 text-ink",
                        useMono
                          ? "font-mono text-[12px] leading-[1.65]"
                          : "font-sans text-[13.5px] leading-relaxed",
                      )}
                    >
                      <HighlightedText
                        text={transcript.transcript}
                        query={findQuery}
                      />
                    </pre>
                  ) : (
                    <p className="text-sm text-ink-muted">
                      No transcribed text is available for this slide yet.
                    </p>
                  )}
                </CollapsibleSection>
              </div>
            ) : null}

            {showSection("map") ? (
              <CollapsibleSection
                title="AI Understanding"
                count={nodeCount}
                defaultOpen
                action={
                  transcript && nodeCount > 0 ? (
                    <div
                      role="group"
                      aria-label="Mind map view mode"
                      className="inline-flex items-center rounded-[6px] border border-border bg-canvas p-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => setMapMode("diagram")}
                        aria-pressed={mapMode === "diagram"}
                        className={cn(
                          "inline-flex h-5.5 items-center gap-1 rounded-[4px] px-2 text-[11px] font-medium transition-colors",
                          mapMode === "diagram"
                            ? "bg-surface text-ink shadow-xs"
                            : "text-ink-muted hover:text-ink",
                        )}
                      >
                        <GitBranch className="h-3 w-3" aria-hidden="true" />
                        Map
                      </button>
                      <button
                        type="button"
                        onClick={() => setMapMode("outline")}
                        aria-pressed={mapMode === "outline"}
                        className={cn(
                          "inline-flex h-5.5 items-center gap-1 rounded-[4px] px-2 text-[11px] font-medium transition-colors",
                          mapMode === "outline"
                            ? "bg-surface text-ink shadow-xs"
                            : "text-ink-muted hover:text-ink",
                        )}
                      >
                        <ListTree className="h-3 w-3" aria-hidden="true" />
                        Outline
                      </button>
                    </div>
                  ) : null
                }
              >
                {transcript ? (
                  mapMode === "diagram" && nodeCount > 0 ? (
                    <MindmapDiagram
                      mindmap={transcript.mindmap}
                      searchTerm={findQuery}
                      onFindInTranscript={handleFindInTranscript}
                    />
                  ) : (
                    <MindmapOutline
                      mindmap={transcript.mindmap}
                      searchTerm={findQuery}
                      onNodeSelect={handleFindInTranscript}
                    />
                  )
                ) : (
                  <p className="text-sm text-ink-muted">
                    No structured understanding is available for this slide yet.
                  </p>
                )}
              </CollapsibleSection>
            ) : null}

            {showSection("unclear") ? (
              <CollapsibleSection
                title="Uncertain content"
                count={transcript ? unclearLines.length : undefined}
                action={
                  unclearLines.length > 0 ? (
                    <Badge tone="warning">Needs review</Badge>
                  ) : null
                }
                defaultOpen={unclearLines.length > 0 || activeTab === "unclear"}
              >
                {!transcript ? (
                  <p className="text-sm text-ink-muted">
                    Available once transcription has completed.
                  </p>
                ) : unclearLines.length === 0 ? (
                  <p className="text-sm text-ink-secondary">
                    No{" "}
                    <code className="rounded bg-surface-muted px-1 py-0.5 font-mono text-xs">
                      [unclear]
                    </code>{" "}
                    markers were flagged in this transcription.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-xs leading-relaxed text-ink-secondary">
                      Lines containing{" "}
                      <code className="rounded bg-surface-muted px-1 py-0.5 font-mono text-[11px]">
                        [unclear]
                      </code>{" "}
                      markers from the transcription:
                    </p>
                    <ul className="space-y-2">
                      {unclearLines.map((line, index) => (
                        <li
                          key={`${index}-${line.slice(0, 12)}`}
                          className="rounded-[7px] border border-warning-border bg-warning-soft px-3 py-2 text-xs leading-relaxed text-warning"
                        >
                          <HighlightedText text={line} query={findQuery} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CollapsibleSection>
            ) : null}
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete Slide ${slide.position}?`}
        description="This permanently removes the slide, its transcription, and the original photograph from storage. This action cannot be undone."
        confirmLabel="Delete slide"
        destructive
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  );
}
