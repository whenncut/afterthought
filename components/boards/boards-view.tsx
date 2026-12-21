"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Layers, Plus, RefreshCw } from "lucide-react";
import { api, getErrorMessage, isUnauthorizedError } from "@/lib/api/client";
import type { BoardSummary, CreatedBoard } from "@/lib/types/api";
import { slideImageUrl } from "@/lib/utils/format";
import { BoardCard, type BoardMeta } from "@/components/boards/board-card";
import { CreateBoardModal } from "@/components/boards/create-board-modal";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";

export function BoardsView() {
  const router = useRouter();
  const toast = useToast();

  const [boards, setBoards] = useState<BoardSummary[]>([]);
  const [metaByBoardId, setMetaByBoardId] = useState<Record<string, BoardMeta>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [boardToDelete, setBoardToDelete] = useState<BoardSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleUnauthorized = useCallback(() => {
    router.replace("/login?error=session_expired");
  }, [router]);

  const loadBoardMetadata = useCallback(
    async (items: BoardSummary[], signal?: AbortSignal) => {
      if (items.length === 0) return;

      setMetaByBoardId((prev) => {
        const next = { ...prev };
        for (const item of items) {
          if (!next[item.id]) {
            next[item.id] = { loading: true };
          }
        }
        return next;
      });

      const results = await Promise.allSettled(
        items.map((item) => api.boards.get(item.id, signal)),
      );
      if (signal?.aborted) return;

      let unauthorized = false;
      setMetaByBoardId((prev) => {
        const next = { ...prev };
        results.forEach((result, index) => {
          const boardId = items[index].id;
          if (result.status === "fulfilled") {
            const slides = result.value.board.slides;
            const firstSlide = slides[0];
            next[boardId] = {
              loading: false,
              slideCount: slides.length,
              thumbnailUrl: firstSlide
                ? firstSlide.imageUrl || slideImageUrl(boardId, firstSlide.id)
                : null,
            };
          } else {
            if (isUnauthorizedError(result.reason)) {
              unauthorized = true;
            }
            next[boardId] = { loading: false, error: true };
          }
        });
        return next;
      });

      if (unauthorized) {
        handleUnauthorized();
      }
    },
    [handleUnauthorized],
  );

  const fetchBoards = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.boards.list(signal);
        if (signal?.aborted) return;
        setBoards(data.boards);
        setLoading(false);
        void loadBoardMetadata(data.boards, signal);
      } catch (err) {
        if (signal?.aborted) return;
        if (isUnauthorizedError(err)) {
          handleUnauthorized();
          return;
        }
        setError(getErrorMessage(err, "Unable to load your boards."));
        setLoading(false);
      }
    },
    [handleUnauthorized, loadBoardMetadata],
  );

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    api.boards
      .list(controller.signal)
      .then((data) => {
        if (cancelled) return;
        setBoards(data.boards);
        setLoading(false);
        void loadBoardMetadata(data.boards, controller.signal);
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;
        if (isUnauthorizedError(err)) {
          handleUnauthorized();
          return;
        }
        setError(getErrorMessage(err, "Unable to load your boards."));
        setLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [handleUnauthorized, loadBoardMetadata]);

  const handleCreated = (created: CreatedBoard) => {
    const summary: BoardSummary = {
      id: created.id,
      name: created.name,
      createdAt: created.createdAt,
      updatedAt: created.createdAt,
    };
    setBoards((prev) => [summary, ...prev]);
    setMetaByBoardId((prev) => ({
      ...prev,
      [summary.id]: { loading: false, slideCount: 0, thumbnailUrl: null },
    }));
    setCreateOpen(false);
    toast.success(`Created "${created.name}".`);
  };

  const handleConfirmDelete = async () => {
    if (!boardToDelete) return;
    setDeleting(true);
    try {
      await api.boards.delete(boardToDelete.id);
      setBoards((prev) => prev.filter((item) => item.id !== boardToDelete.id));
      toast.success(`Deleted "${boardToDelete.name}".`);
      setBoardToDelete(null);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }
      toast.error(getErrorMessage(err, "Unable to delete board."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-5 py-7 md:px-10 md:py-10">
      <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-medium tracking-[-0.02em] text-ink">
            My boards
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Your captured ideas, all in one place.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => setCreateOpen(true)}
          className="self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Board
        </Button>
      </header>

      <div className="mt-7 flex-1">
        {loading ? (
          <div
            aria-label="Loading boards"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-[10px] border border-border bg-surface"
              >
                <Skeleton className="aspect-[16/10] w-full rounded-none" />
                <div className="space-y-2 p-4">
                  <Skeleton className="h-4 w-3/5" />
                  <Skeleton className="h-3.5 w-2/5" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-[10px] border border-border bg-surface px-6 py-14 text-center"
          >
            <AlertCircle
              className="h-6 w-6 text-danger"
              aria-hidden="true"
            />
            <h2 className="mt-3 text-base font-medium text-ink">
              Couldn&apos;t load your boards
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
              {error}
            </p>
            <Button
              variant="secondary"
              className="mt-5"
              onClick={() => void fetchBoards()}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </Button>
          </div>
        ) : boards.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-border-strong bg-surface px-6 py-20 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-border bg-surface-muted text-ink-muted">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-medium text-ink">
              Nothing here yet.
            </h2>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-secondary">
              Your whiteboard ideas will live here. Create your first board to
              get started.
            </p>
            <Button
              variant="primary"
              className="mt-6"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Board
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {boards.map((board) => (
              <BoardCard
                key={board.id}
                board={board}
                meta={metaByBoardId[board.id]}
                onOpen={(id) => router.push(`/boards/${id}`)}
                onDelete={(target) => setBoardToDelete(target)}
              />
            ))}
          </div>
        )}
      </div>

      <CreateBoardModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
        onUnauthorized={handleUnauthorized}
      />

      <ConfirmDialog
        open={Boolean(boardToDelete)}
        title={`Delete "${boardToDelete?.name ?? ""}"?`}
        description="This permanently deletes the board along with all of its slides, transcriptions, and stored original images. This action cannot be undone."
        confirmLabel="Delete board"
        destructive
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setBoardToDelete(null)}
      />
    </div>
  );
}
