"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  ApiClientError,
  api,
  getErrorMessage,
  isUnauthorizedError,
} from "@/lib/api/client";
import type { BoardDetail, SlideDetail } from "@/lib/types/api";
import {
  formatBytes,
  formatDateTime,
  slideImageUrl,
} from "@/lib/utils/format";
import { extractUnclearLines } from "@/lib/utils/transcript";
import { ImageViewer } from "@/components/slides/image-viewer";
import { MindmapOutline } from "@/components/slides/mindmap-outline";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";

function formatContentType(contentType: string): string {
  if (contentType === "image/jpeg") return "JPEG";
  if (contentType === "image/png") return "PNG";
  if (contentType === "image/webp") return "WebP";
  return contentType;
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

  const [board, setBoard] = useState<BoardDetail | null>(null);
  const [slide, setSlide] = useState<SlideDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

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
      toast.success("Transcription copied to clipboard.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-1 flex-col">
        <div className="flex h-14 items-center justify-between border-b border-border bg-surface px-5">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(380px,0.8fr)]">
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
        <Link href={board ? `/boards/${board.id}` : "/"} className="mt-5">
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

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:h-screen">
      {/* Compact top navigation bar */}
      <header className="flex min-h-[56px] shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2.5 md:px-5">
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
            <StatusBadge status={slide.processingStatus} className="ml-1.5" />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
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
              Retry transcription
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

      {/* Split-screen body */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(380px,0.75fr)]">
        {/* Left: Original photograph */}
        <div className="min-h-[380px] border-b border-border lg:min-h-0 lg:border-r lg:border-b-0">
          <ImageViewer
            src={imageSrc}
            alt={`Original whiteboard photograph for Slide ${slide.position} in ${board.name}`}
            metaLabel={metaLabel}
          />
        </div>

        {/* Right: Structured read-only AI output */}
        <aside
          aria-label="Extracted whiteboard knowledge"
          className="flex min-h-0 flex-col overflow-y-auto bg-surface"
        >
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
                      "AI transcription failed. The original image is preserved; check your Gemini API key and try again."}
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

          <CollapsibleSection title="Overview" defaultOpen>
            {transcript?.understandingBrief ? (
              <p className="text-sm leading-relaxed text-ink">
                {transcript.understandingBrief}
              </p>
            ) : (
              <p className="text-sm text-ink-muted">
                No overview is available for this slide yet.
              </p>
            )}
          </CollapsibleSection>

          <CollapsibleSection
            title="Transcription"
            defaultOpen
            badge={
              transcript?.transcript ? (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleCopyTranscript();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      event.stopPropagation();
                      void handleCopyTranscript();
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-[5px] border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-accent" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </span>
              ) : null
            }
          >
            {transcript?.transcript ? (
              <pre className="whitespace-pre-wrap rounded-[8px] border border-border bg-canvas p-3.5 font-sans text-[13.5px] leading-relaxed text-ink">
                {transcript.transcript}
              </pre>
            ) : (
              <p className="text-sm text-ink-muted">
                No transcribed text is available for this slide yet.
              </p>
            )}
          </CollapsibleSection>

          <CollapsibleSection
            title="AI Understanding"
            count={transcript?.mindmap.nodes.length}
            defaultOpen
          >
            {transcript ? (
              <MindmapOutline mindmap={transcript.mindmap} />
            ) : (
              <p className="text-sm text-ink-muted">
                No structured understanding is available for this slide yet.
              </p>
            )}
          </CollapsibleSection>

          <CollapsibleSection
            title="Uncertain content"
            count={transcript ? unclearLines.length : undefined}
            badge={
              unclearLines.length > 0 ? (
                <Badge tone="warning">Needs review</Badge>
              ) : null
            }
            defaultOpen={unclearLines.length > 0}
          >
            {!transcript ? (
              <p className="text-sm text-ink-muted">
                Available once transcription has completed.
              </p>
            ) : unclearLines.length === 0 ? (
              <p className="text-sm text-ink-secondary">
                No <code className="rounded bg-surface-muted px-1 py-0.5 font-mono text-xs">[unclear]</code>{" "}
                markers were flagged in this transcription.
              </p>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs leading-relaxed text-ink-secondary">
                  Lines below contain <code className="rounded bg-surface-muted px-1 py-0.5 font-mono text-[11px]">[unclear]</code>{" "}
                  markers where the handwriting could not be read reliably.
                </p>
                <ul className="space-y-2">
                  {unclearLines.map((line, index) => (
                    <li
                      key={`${index}-${line.slice(0, 12)}`}
                      className="rounded-[7px] border border-warning-border bg-warning-soft px-3 py-2 text-xs leading-relaxed text-warning"
                    >
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CollapsibleSection>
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
