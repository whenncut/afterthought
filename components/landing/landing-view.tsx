import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";

export function LandingView() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="mx-auto flex h-16 w-full max-w-[960px] items-center justify-between px-5 md:px-8">
        <Link href="/" className="rounded-[6px]">
          <BrandMark />
        </Link>
        <Link
          href="/login"
          className="inline-flex h-9 items-center rounded-[8px] border border-border-strong bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
        >
          Sign in
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-col justify-center px-5 py-10 md:px-8 md:py-16">
        <div className="max-w-[600px]">
          <h1 className="text-[32px] leading-[1.15] font-medium tracking-[-0.025em] text-ink sm:text-[40px]">
            Your ideas shouldn&apos;t disappear when the whiteboard is erased.
          </h1>
          <p className="mt-4 text-[15.5px] leading-relaxed text-ink-secondary">
            Whiteboard is a personal archive for physical whiteboards. Upload
            photographs, extract readable transcripts and idea maps with your
            own Gemini key, and search across everything you&apos;ve captured.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-ink bg-ink px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
            >
              <span>Get started</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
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
        <span>Whiteboard</span>
        <Link href="/login" className="hover:text-ink">
          Continue with Google
        </Link>
      </footer>
    </div>
  );
}
