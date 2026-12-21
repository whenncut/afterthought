"use client";

import { useState, type FormEvent } from "react";
import { api, getErrorMessage, isUnauthorizedError } from "@/lib/api/client";
import type { CreatedBoard } from "@/lib/types/api";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

const MAX_NAME_LENGTH = 120;

export function CreateBoardModal({
  open,
  onClose,
  onCreated,
  onUnauthorized,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (board: CreatedBoard) => void;
  onUnauthorized: () => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    if (submitting) return;
    setName("");
    setError(null);
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter a name for your board.");
      return;
    }
    if (trimmed.length > MAX_NAME_LENGTH) {
      setError(`Board name must be at most ${MAX_NAME_LENGTH} characters.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const { board } = await api.boards.create(trimmed);
      setName("");
      onCreated(board);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        onUnauthorized();
        return;
      }
      setError(getErrorMessage(err, "Unable to create board."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="New board"
      description="Create a space to group related whiteboard photographs."
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="new-board-name"
              className="text-xs font-medium text-ink"
            >
              Board name
            </label>
            <span className="text-[11px] text-ink-muted tabular-nums">
              {name.trim().length}/{MAX_NAME_LENGTH}
            </span>
          </div>
          <input
            id="new-board-name"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Q3 Product Architecture"
            maxLength={MAX_NAME_LENGTH}
            disabled={submitting}
            autoComplete="off"
            aria-invalid={error ? "true" : undefined}
            aria-describedby={error ? "new-board-error" : undefined}
            className="h-10 w-full rounded-[8px] border border-border-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none disabled:opacity-60"
          />
          {error ? (
            <p
              id="new-board-error"
              role="alert"
              className="text-xs text-danger"
            >
              {error}
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-3.5 pb-2">
          <Button
            variant="secondary"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            Create board
          </Button>
        </div>
      </form>
    </Modal>
  );
}
