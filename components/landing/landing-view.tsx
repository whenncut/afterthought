"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Loader2, Play } from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { GitHubStarButton } from "@/components/ui/github-star-button";

export function LandingView({
  isAuthenticated = false,
  errorMessage = null,
}: {
  isAuthenticated?: boolean;
  errorMessage?: string | null;
}) {
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    const onPageShow = () => setRedirecting(false);
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const handleStartOAuth = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (redirecting) {
      event.preventDefault();
      return;
    }
    setRedirecting(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="mx-auto flex h-16 w-full max-w-[960px] items-center justify-between gap-3 px-5 md:px-8">
        <Link href="/" className="rounded-[8px]">
          <BrandMark size="lg" />
        </Link>
        <div className="flex items-center gap-2">
          <GitHubStarButton compact />
          {isAuthenticated ? (
            <Link
              href="/board"
              className="inline-flex h-9 items-center rounded-[8px] border border-ink bg-ink px-3.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover sm:text-sm"
            >
              My Boards
            </Link>
          ) : (
            <a
              href="/api/auth/google"
              onClick={handleStartOAuth}
              aria-disabled={redirecting || undefined}
              className="inline-flex h-9 items-center rounded-[8px] border border-border-strong bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:bg-surface-muted aria-disabled:pointer-events-none aria-disabled:opacity-60"
            >
              {redirecting ? "Signing in…" : "Sign in"}
            </a>
          )}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-col justify-center px-5 py-10 md:px-8 md:py-16">
        <div className="max-w-[600px]">
          <h1 className="text-[32px] leading-[1.15] font-medium tracking-[-0.025em] text-ink sm:text-[40px]">
            Your ideas shouldn&apos;t disappear when the whiteboard is erased.
          </h1>
          <p className="mt-4 text-[15.5px] leading-relaxed text-ink-secondary">
            Afterthought is a personal archive for physical whiteboards. Upload
            photographs, extract readable transcripts and idea maps with your
            own Gemini key, and search across everything you&apos;ve captured.
          </p>

          {errorMessage ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-[8px] border border-danger-border bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {isAuthenticated ? (
              <Link
                href="/board"
                className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-ink bg-ink px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <span>Open My Boards</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <a
                href="/api/auth/google"
                onClick={handleStartOAuth}
                aria-disabled={redirecting || undefined}
                className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-ink bg-ink px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover aria-disabled:pointer-events-none aria-disabled:opacity-60"
              >
                {redirecting ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
                <span>{redirecting ? "Redirecting to Google…" : "Get started"}</span>
                {!redirecting ? (
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                ) : null}
              </a>
            )}
            <GitHubStarButton />
          </div>
        </div>

        {/* Demo video container — replace the inner placeholder with a <video> element */}
        <section
          aria-label="Product demo"
          className="mt-10 overflow-hidden rounded-[12px] border border-border bg-surface shadow-[0_2px_12px_rgba(32,33,31,0.04)] md:mt-12"
        >
          <div className="dot-grid-surface flex aspect-video w-full flex-col items-center justify-center p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border-strong bg-surface text-ink shadow-xs">
              <Play className="ml-0.5 h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-medium text-ink">Demo video</p>
            <p className="mt-1 text-xs text-ink-muted">
              Walkthrough coming soon
            </p>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-[960px] items-center justify-between px-5 py-6 text-xs text-ink-muted md:px-8">
        <span>Afterthought</span>
        {isAuthenticated ? (
          <Link href="/board" className="hover:text-ink">
            My Boards
          </Link>
        ) : (
          <a href="/api/auth/google" className="hover:text-ink">
            Continue with Google
          </a>
        )}
      </footer>
    </div>
  );
}
