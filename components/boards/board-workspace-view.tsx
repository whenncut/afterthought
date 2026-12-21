"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronRight,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  ApiClientError,
  api,
  getErrorMessage,
  isUnauthorizedError,
} from "@/lib/api/client";
import type {
  AiCredentialStatus,
  BoardDetail,
  SlideDetail,
} from "@/lib/types/api";
import { formatRelativeDate, formatSlideCount } from "@/lib/utils/format";
import { SlideCard } from "@/components/slides/slide-card";
import {
  SlideUploadControl,
  validateSlideFile,
} from "@/components/slides/slide-upload-control";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";

export function BoardWorkspaceView({ boardId }: { boardId: string }) {
  const router = useRouter();
  const toast = useToast();

  const [board, setBoard] = useState<BoardDetail | null>(null);
  const [aiStatus, setAiStatus] = useState<AiCredentialStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const dragDepthRef = useRef(0);
  const [retryingSlideId, setRetryingSlideId] = useState<string | null>(null);
  const [slideToDelete, setSlideToDelete] = useState<SlideDetail | null>(null);
  const [deletingSlide, setDeletingSlide] = useState(false);
  const [deleteBoardOpen, setDeleteBoardOpen] = useState(false);
  const [deletingBoard, setDeletingBoard] = useState(false);

  const handleUnauthorized = useCallback(() => {
    router.replace("/login?error=session_expired");
  }, [router]);

  const fetchBoard = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const [boardRes, aiRes] = await Promise.allSettled([
          api.boards.get(boardId, signal),
          api.aiCredentials.status(signal),
        ]);
        if (signal?.aborted) return;

        if (boardRes.status === "rejected") {
          const reason = boardRes.reason;
          if (isUnauthorizedError(reason)) {
            handleUnauthorized();
            return;
          }
          if (
            reason instanceof ApiClientError &&
            (reason.status === 404 || reason.status === 400)
          ) {
            setNotFound(true);
          } else {
            setError(getErrorMessage(reason, "Unable to load this board."));
          }
          setLoading(false);
          return;
        }

        setBoard(boardRes.value.board);
        if (aiRes.status === "fulfilled") {
          setAiStatus(aiRes.value);
        } else if (isUnauthorizedError(aiRes.reason)) {
          handleUnauthorized();
          return;
        }
        setLoading(false);
      } catch (err) {
        if (signal?.aborted) return;
        if (isUnauthorizedError(err)) {
          handleUnauthorized();
          return;
        }
        setError(getErrorMessage(err, "Unable to load this board."));
        setLoading(false);
      }
    },
    [boardId, handleUnauthorized],
  );

  const refreshBoardSilently = useCallback(async () => {
    try {
      const { board: latest } = await api.boards.get(boardId);
      setBoard(latest);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        handleUnauthorized();
      }
    }
  }, [boardId, handleUnauthorized]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    Promise.allSettled([
      api.boards.get(boardId, controller.signal),
      api.aiCredentials.status(controller.signal),
    ]).then(([boardRes, aiRes]) => {
      if (cancelled || controller.signal.aborted) return;

      if (boardRes.status === "rejected") {
        const reason = boardRes.reason;
        if (isUnauthorizedError(reason)) {
          handleUnauthorized();
          return;
        }
        if (
          reason instanceof ApiClientError &&
          (reason.status === 404 || reason.status === 400)
        ) {
          setNotFound(true);
        } else {
          setError(getErrorMessage(reason, "Unable to load this board."));
        }
        setLoading(false);
        return;
      }

      setBoard(boardRes.value.board);
      if (aiRes.status === "fulfilled") {
        setAiStatus(aiRes.value);
      } else if (isUnauthorizedError(aiRes.reason)) {
        handleUnauthorized();
        return;
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [boardId, handleUnauthorized]);

  const handleUploadFile = async (file: File) => {
    if (uploading) return;
    setUploading(true);
    setUploadError(null);
    try {
      const { slide } = await api.slides.upload(boardId, file);
      await refreshBoardSilently();
      if (slide.processingStatus === "completed") {
        toast.success(`Slide ${slide.position} uploaded and transcribed.`);
      } else if (slide.processingStatus === "failed") {
        toast.error(
          slide.processingError ||
            `Slide ${slide.position} was saved, but transcription failed.`,
        );
      } else {
        toast.info(`Slide ${slide.position} uploaded.`);
      }
    } catch (err) {
      if (isUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }
      const message = getErrorMessage(err, "Unable to upload image.");
      setUploadError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const handleRetrySlide = async (slide: SlideDetail) => {
    if (retryingSlideId) return;
    setRetryingSlideId(slide.id);
    setUploadError(null);
    try {
      const { slide: updated } = await api.slides.retry(boardId, slide.id);
      setBoard((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          slides: prev.slides.map((item) =>
            item.id === updated.id
              ? {
                  ...item,
                  processingStatus: updated.processingStatus,
                  transcript: updated.transcript,
                  processingError: updated.processingError,
                }
              : item,
          ),
        };
      });
      await refreshBoardSilently();
      if (updated.processingStatus === "completed") {
        toast.success(`Slide ${slide.position} transcribed successfully.`);
      } else if (updated.processingStatus === "failed") {
        toast.error(
          updated.processingError ||
            `Retry failed for slide ${slide.position}.`,
        );
      }
    } catch (err) {
      if (isUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }
      toast.error(getErrorMessage(err, "Unable to retry transcription."));
    } finally {
      setRetryingSlideId(null);
    }
  };

  const handleConfirmDeleteSlide = async () => {
    if (!slideToDelete) return;
    setDeletingSlide(true);
    try {
      await api.slides.delete(boardId, slideToDelete.id);
      setBoard((prev) =>
        prev
          ? {
              ...prev,
              slides: prev.slides.filter(
                (item) => item.id !== slideToDelete.id,
              ),
            }
          : prev,
      );
      toast.success(`Deleted slide ${slideToDelete.position}.`);
      setSlideToDelete(null);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }
      toast.error(getErrorMessage(err, "Unable to delete slide."));
    } finally {
      setDeletingSlide(false);
    }
  };

  const handleConfirmDeleteBoard = async () => {
    if (!board) return;
    setDeletingBoard(true);
    try {
      await api.boards.delete(board.id);
      toast.success(`Deleted "${board.name}".`);
      router.push("/board");
    } catch (err) {
      if (isUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }
      toast.error(getErrorMessage(err, "Unable to delete board."));
      setDeletingBoard(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-5 py-7 md:px-10 md:py-10">
        <Skeleton className="h-4 w-36" />
        <div className="mt-4 flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-44" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-36" />
            <Skeleton className="h-9 w-9" />
          </div>
        </div>
        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-[10px] border border-border bg-surface"
            >
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-5 w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col items-center justify-center px-5 py-20 text-center">
        <h1 className="text-lg font-medium text-ink">Board not found</h1>
        <p className="mt-1.5 max-w-sm text-sm text-ink-secondary">
          This board doesn&apos;t exist or may have been deleted.
        </p>
        <Link href="/board" className="mt-5">
          <Button variant="secondary">Back to My Boards</Button>
        </Link>
      </div>
    );
  }

  if (error || !board) {
    return (
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-5 py-10 md:px-10">
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-[10px] border border-border bg-surface px-6 py-14 text-center"
        >
          <AlertCircle className="h-6 w-6 text-danger" aria-hidden="true" />
          <h1 className="mt-3 text-base font-medium text-ink">
            Couldn&apos;t load board
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
            {error || "An unexpected error occurred."}
          </p>
          <div className="mt-5 flex items-center gap-2">
            <Link href="/board">
              <Button variant="ghost">Back to My Boards</Button>
            </Link>
            <Button variant="secondary" onClick={() => void fetchBoard()}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    if (!isDraggingFile) setIsDraggingFile(true);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = uploading ? "none" : "copy";
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDraggingFile(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDraggingFile(false);
    if (uploading) return;
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    const validationError = validateSlideFile(file);
    if (validationError) {
      setUploadError(validationError);
      toast.error(validationError);
      return;
    }
    void handleUploadFile(file);
  };

  const aiMissing = aiStatus !== null && !aiStatus.configured;

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-5 py-7 md:px-10 md:py-10"
    >
      {isDraggingFile ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-4 z-40 flex items-center justify-center rounded-[12px] border-2 border-dashed border-ink bg-canvas/90 backdrop-blur-[2px]"
        >
          <div className="flex flex-col items-center gap-2 rounded-[10px] border border-border bg-surface px-8 py-6 shadow-sm">
            <ImagePlus className="h-6 w-6 text-ink" />
            <p className="text-sm font-medium text-ink">
              Drop photograph to upload
            </p>
            <p className="text-xs text-ink-muted">JPEG, PNG, or WebP · Max 10 MB</p>
          </div>
        </div>
      ) : null}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-ink-muted"
      >
        <Link href="/board" className="transition-colors hover:text-ink">
          My Boards
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="truncate text-ink-secondary" aria-current="page">
          {board.name}
        </span>
      </nav>

      <header className="mt-3 flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-[22px] font-medium tracking-[-0.02em] text-ink">
            {board.name}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-ink-secondary">
            <span>{formatSlideCount(board.slides.length)}</span>
            <span aria-hidden="true" className="text-ink-muted">
              ·
            </span>
            <time dateTime={board.updatedAt}>
              Updated {formatRelativeDate(board.updatedAt)}
            </time>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SlideUploadControl
            uploading={uploading}
            onFileSelected={(file) => void handleUploadFile(file)}
            onValidationError={(msg) => {
              setUploadError(msg);
              toast.error(msg);
            }}
          />
          <Button
            variant="dangerOutline"
            size="md"
            aria-label="Delete board"
            onClick={() => setDeleteBoardOpen(true)}
            disabled={uploading}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Delete board</span>
          </Button>
        </div>
      </header>

      {aiMissing ? (
        <div
          role="status"
          className="mt-5 flex flex-col gap-3 rounded-[8px] border border-warning-border bg-warning-soft px-4 py-3 text-sm text-warning sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <p className="leading-snug">
              Configure your Gemini API key before uploading slides so
              whiteboard transcription can run.
            </p>
          </div>
          <Link href="/settings/ai" className="shrink-0">
            <Button size="sm" variant="secondary">
              Open AI Settings
            </Button>
          </Link>
        </div>
      ) : null}

      {uploading ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 flex items-center gap-3 rounded-[8px] border border-accent-border bg-accent-soft px-4 py-3 text-sm text-accent"
        >
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin"
            aria-hidden="true"
          />
          <p>
            Uploading your photograph and running Gemini transcription. This may
            take up to a minute.
          </p>
        </div>
      ) : null}

      {uploadError && !uploading ? (
        <div
          role="alert"
          className="mt-5 flex items-start justify-between gap-3 rounded-[8px] border border-danger-border bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="shrink-0 text-xs font-medium underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <div className="mt-7 flex-1">
        {board.slides.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-border-strong bg-surface px-6 py-20 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-border bg-surface-muted text-ink-muted">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-medium text-ink">
              No whiteboard photographs yet
            </h2>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-secondary">
              Upload a JPEG, PNG, or WebP photograph (up to 10 MB) to archive
              and transcribe it with Gemini.
            </p>
            <div className="mt-6">
              <SlideUploadControl
                uploading={uploading}
                label="Upload first image"
                onFileSelected={(file) => void handleUploadFile(file)}
                onValidationError={(msg) => {
                  setUploadError(msg);
                  toast.error(msg);
                }}
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {board.slides.map((slide) => (
              <SlideCard
                key={slide.id}
                boardId={board.id}
                slide={slide}
                retrying={retryingSlideId === slide.id}
                onOpen={(slideId) =>
                  router.push(`/boards/${board.id}/slides/${slideId}`)
                }
                onRetry={(target) => void handleRetrySlide(target)}
                onDelete={(target) => setSlideToDelete(target)}
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(slideToDelete)}
        title={`Delete Slide ${slideToDelete?.position ?? ""}?`}
        description="This permanently removes the slide, its transcription, and the original photograph from storage. This action cannot be undone."
        confirmLabel="Delete slide"
        destructive
        loading={deletingSlide}
        onConfirm={() => void handleConfirmDeleteSlide()}
        onClose={() => setSlideToDelete(null)}
      />

      <ConfirmDialog
        open={deleteBoardOpen}
        title={`Delete "${board.name}"?`}
        description="This permanently deletes the board along with all of its slides, transcriptions, and stored original images. This action cannot be undone."
        confirmLabel="Delete board"
        destructive
        loading={deletingBoard}
        onConfirm={() => void handleConfirmDeleteBoard()}
        onClose={() => setDeleteBoardOpen(false)}
      />
    </div>
  );
}
