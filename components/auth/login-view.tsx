"use client";

import { useEffect, useState } from "react";
import { AlertCircle, ArrowUpRight, Loader2 } from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";

function GoogleMark() {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className="h-[18px] w-[18px] shrink-0"
    >
      <path
        fill="#4285F4"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.7-5.1c-1.8 1.2-4 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.3A20 20 0 0 0 24 44Z"
      />
      <path
        fill="#FBBC05"
        d="M12.8 27.9a12 12 0 0 1 0-7.8v-5.3H5.9a20 20 0 0 0 0 18.4l6.9-5.3Z"
      />
      <path
        fill="#EA4335"
        d="M24 11.9c3 0 5.7 1 7.8 3.1l5.9-5.9A19.7 19.7 0 0 0 24 4 20 20 0 0 0 5.9 14.8l6.9 5.3c1.6-4.7 6-8.2 11.2-8.2Z"
      />
    </svg>
  );
}

export function LoginView({ errorMessage }: { errorMessage?: string | null }) {
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    const onPageShow = () => setRedirecting(false);
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <div className="mx-auto flex w-full max-w-[1040px] flex-1 items-center justify-center px-5 py-10 md:px-8">
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-[10px] border border-border bg-surface md:grid-cols-[1.15fr_0.85fr]">
          {/* Left editorial column */}
          <div className="flex flex-col justify-between border-b border-border bg-surface-muted/45 p-8 md:border-r md:border-b-0 md:p-12">
            <div>
              <BrandMark />
              <div className="mt-10 md:mt-14">
                <h1 className="max-w-[18ch] text-[28px] leading-[1.2] font-medium tracking-[-0.025em] text-ink md:text-[32px]">
                  Your ideas shouldn&apos;t disappear when the whiteboard is
                  erased.
                </h1>
                <p className="mt-4 max-w-[40ch] text-[15px] leading-relaxed text-ink-secondary">
                  Capture your whiteboard. Turn it into knowledge you can
                  revisit.
                </p>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-3 border-t border-border pt-6 text-xs text-ink-secondary sm:grid-cols-3 md:mt-14">
              <div>
                <p className="font-medium text-ink">Archive</p>
                <p className="mt-0.5 text-ink-muted">
                  Original photos preserved
                </p>
              </div>
              <div>
                <p className="font-medium text-ink">Transcribe</p>
                <p className="mt-0.5 text-ink-muted">
                  Structured with your Gemini key
                </p>
              </div>
              <div>
                <p className="font-medium text-ink">Search</p>
                <p className="mt-0.5 text-ink-muted">
                  Find past notes across boards
                </p>
              </div>
            </div>
          </div>

          {/* Right sign-in column */}
          <div className="flex flex-col justify-center p-8 md:p-12">
            <div className="py-4 md:py-10">
              <p className="text-xs font-medium tracking-[0.04em] text-ink-muted uppercase">
                Sign in
              </p>
              <h2 className="mt-2 text-xl font-medium tracking-[-0.015em] text-ink">
                Open your workspace
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Sign in with your Google account to access your private boards
                and captured slides.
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

              <a
                href="/api/auth/google"
                onClick={(event) => {
                  if (redirecting) {
                    event.preventDefault();
                    return;
                  }
                  setRedirecting(true);
                }}
                aria-disabled={redirecting || undefined}
                className="mt-6 flex h-11 w-full items-center justify-center gap-2.5 rounded-[8px] border border-border-strong bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-muted aria-disabled:pointer-events-none aria-disabled:opacity-60"
              >
                {redirecting ? (
                  <Loader2
                    className="h-4 w-4 animate-spin text-ink-secondary"
                    aria-hidden="true"
                  />
                ) : (
                  <GoogleMark />
                )}
                <span>
                  {redirecting
                    ? "Redirecting to Google…"
                    : "Continue with Google"}
                </span>
                {!redirecting ? (
                  <ArrowUpRight
                    className="ml-auto h-4 w-4 text-ink-muted"
                    aria-hidden="true"
                  />
                ) : null}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
