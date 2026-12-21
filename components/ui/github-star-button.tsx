"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils/format";

const REPO_PATH = "whenncut/afterthought";
const REPO_URL = `https://github.com/${REPO_PATH}`;

function GitHubMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

export function GitHubStarButton({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const [stars, setStars] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`https://api.github.com/repos/${REPO_PATH}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { stargazers_count?: unknown } | null) => {
        if (data && typeof data.stargazers_count === "number") {
          setStars(data.stargazers_count);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  return (
    <a
      href={REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Star Afterthought on GitHub"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[8px] border border-border-strong bg-surface font-medium text-ink shadow-[0_1px_2px_rgba(32,33,31,0.04)] transition-colors hover:border-ink hover:bg-surface-muted",
        compact ? "h-9 px-2.5 text-xs" : "h-10 px-3.5 text-sm",
        className,
      )}
    >
      <GitHubMark className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      <Star
        className={cn(
          "text-ink-muted",
          compact ? "h-3 w-3" : "h-3.5 w-3.5",
        )}
        aria-hidden="true"
      />
      <span className={compact ? "hidden sm:inline" : undefined}>
        {compact ? "Star" : "Star on GitHub"}
      </span>
      {stars !== null ? (
        <span className="rounded-[5px] bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary tabular-nums">
          {stars}
        </span>
      ) : null}
    </a>
  );
}
