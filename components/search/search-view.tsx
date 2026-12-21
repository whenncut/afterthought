"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowUpRight, Loader2, Search, X } from "lucide-react";
import { api, getErrorMessage, isUnauthorizedError } from "@/lib/api/client";
import type { SearchResultItem } from "@/lib/types/api";
import { slideImageUrl } from "@/lib/utils/format";
import { getSearchExcerpt, splitHighlightParts } from "@/lib/utils/transcript";
import { AuthImage } from "@/components/ui/auth-image";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const MAX_QUERY_LENGTH = 200;
const DEBOUNCE_MS = 300;

function HighlightedText({ text, query }: { text: string; query: string }) {
  const parts = splitHighlightParts(text, query);
  return (
    <>
      {parts.map((part, index) =>
        part.match ? (
          <mark
            key={index}
            className="rounded-[3px] bg-highlight px-0.5 font-medium text-ink"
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

export function SearchView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [activeQuery, setActiveQuery] = useState("");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const handleUnauthorized = useCallback(() => {
    router.replace("/login?error=session_expired");
  }, [router]);

  const runSearch = useCallback(
    async (term: string, signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.search.query(term, signal);
        if (signal?.aborted) return;
        setResults(data.results);
        setActiveQuery(term);
        setHasSearched(true);
        setLoading(false);
      } catch (err) {
        if (signal?.aborted) return;
        if (isUnauthorizedError(err)) {
          handleUnauthorized();
          return;
        }
        setError(getErrorMessage(err, "Unable to search your boards."));
        setActiveQuery(term);
        setHasSearched(true);
        setLoading(false);
      }
    },
    [handleUnauthorized],
  );

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length > MAX_QUERY_LENGTH) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void runSearch(trimmed, controller.signal);
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, runSearch]);

  const handleQueryChange = (nextValue: string) => {
    setQuery(nextValue);
    const nextTrimmed = nextValue.trim();
    if (!nextTrimmed) {
      setResults([]);
      setError(null);
      setLoading(false);
      setHasSearched(false);
      setActiveQuery("");
    } else if (nextTrimmed.length > MAX_QUERY_LENGTH) {
      setLoading(false);
      setError(`Search query must be ${MAX_QUERY_LENGTH} characters or fewer.`);
    } else if (error) {
      setError(null);
    }
  };

  const trimmed = query.trim();

  return (
    <div className="mx-auto flex w-full max-w-[960px] flex-1 flex-col px-5 py-7 md:px-10 md:py-10">
      <header className="pb-6">
        <h1 className="text-[22px] font-medium tracking-[-0.02em] text-ink">
          Search
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Find exact words or phrases across transcriptions and overviews.
        </p>
      </header>

      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          placeholder="Search anything you've written on a whiteboard..."
          maxLength={MAX_QUERY_LENGTH}
          autoFocus
          aria-label="Search whiteboard content"
          className="h-12 w-full rounded-[10px] border border-border-strong bg-surface pr-11 pl-10 text-[15px] text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
        />
        {loading ? (
          <Loader2
            aria-label="Searching"
            className="absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 animate-spin text-ink-muted"
          />
        ) : query ? (
          <button
            type="button"
            onClick={() => {
              handleQueryChange("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[6px] text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <p className="mt-2.5 text-xs text-ink-muted">
        Case-insensitive text search across your saved slides (up to 50
        results).
      </p>

      <div className="mt-7 flex-1">
        {!trimmed ? (
          <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-border-strong bg-surface px-6 py-16 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-[9px] border border-border bg-surface-muted text-ink-muted">
              <Search className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <h2 className="mt-3.5 text-sm font-medium text-ink">
              Search your archive
            </h2>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-secondary">
              Type a keyword, decision, heading, or phrase from any transcribed
              whiteboard to jump straight to that slide.
            </p>
          </div>
        ) : loading && !hasSearched ? (
          <div aria-label="Searching" className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="flex gap-4 rounded-[10px] border border-border bg-surface p-4"
              >
                <Skeleton className="h-20 w-28 shrink-0 rounded-[7px]" />
                <div className="flex-1 space-y-2 py-1">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3.5 w-full" />
                  <Skeleton className="h-3.5 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-[10px] border border-border bg-surface px-6 py-12 text-center"
          >
            <AlertCircle className="h-5 w-5 text-danger" aria-hidden="true" />
            <p className="mt-2.5 text-sm font-medium text-ink">Search failed</p>
            <p className="mt-1 max-w-md text-xs text-ink-secondary">{error}</p>
            <Button
              size="sm"
              variant="secondary"
              className="mt-4"
              onClick={() => void runSearch(trimmed)}
            >
              Try again
            </Button>
          </div>
        ) : hasSearched && results.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[10px] border border-border bg-surface px-6 py-14 text-center">
            <h2 className="text-sm font-medium text-ink">No matching slides</h2>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-secondary">
              No slides matched &ldquo;{activeQuery}&rdquo;. Try a shorter
              phrase or a different keyword.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>
                {results.length === 1
                  ? "1 matching slide"
                  : `${results.length} matching slides`}
                {activeQuery ? ` for "${activeQuery}"` : ""}
              </span>
            </div>

            <ul className="space-y-3">
              {results.map((result) => {
                const href = `/boards/${result.boardId}/slides/${result.slideId}`;
                const transcriptText = result.transcript?.transcript ?? "";
                const briefText = result.transcript?.understandingBrief ?? "";
                const transcriptMatches = transcriptText
                  .toLowerCase()
                  .includes(activeQuery.toLowerCase());
                const excerpt = transcriptMatches
                  ? getSearchExcerpt(transcriptText, activeQuery)
                  : transcriptText
                    ? getSearchExcerpt(transcriptText, "", 75)
                    : "";

                return (
                  <li key={`${result.boardId}-${result.slideId}`}>
                    <Link
                      href={href}
                      className="group flex flex-col gap-4 rounded-[10px] border border-border bg-surface p-4 transition-colors hover:border-border-strong sm:flex-row sm:items-start"
                    >
                      <AuthImage
                        src={slideImageUrl(result.boardId, result.slideId)}
                        alt={`Thumbnail for Slide ${result.position} in ${result.boardName}`}
                        containerClassName="h-32 w-full shrink-0 rounded-[7px] border border-border sm:h-24 sm:w-32"
                        className="h-full w-full object-cover"
                      />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                            <span className="font-medium text-ink transition-colors group-hover:text-accent">
                              {result.boardName}
                            </span>
                            <span aria-hidden="true" className="text-ink-muted">
                              ·
                            </span>
                            <span className="text-ink-secondary">
                              Slide {result.position}
                            </span>
                          </div>
                          <ArrowUpRight
                            className="h-4 w-4 shrink-0 text-ink-muted transition-colors group-hover:text-accent"
                            aria-hidden="true"
                          />
                        </div>

                        {briefText ? (
                          <p className="line-clamp-2 text-xs leading-relaxed text-ink">
                            <HighlightedText
                              text={briefText}
                              query={activeQuery}
                            />
                          </p>
                        ) : null}

                        {excerpt ? (
                          <p className="line-clamp-2 rounded-[6px] border border-border bg-canvas px-2.5 py-1.5 text-xs leading-relaxed text-ink-secondary">
                            <HighlightedText
                              text={excerpt}
                              query={activeQuery}
                            />
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
