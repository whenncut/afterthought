"use client";

import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 py-16 text-center">
      <BrandMark />
      <div className="mt-8 flex h-10 w-10 items-center justify-center rounded-[8px] border border-danger-border bg-danger-soft text-danger">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-xl font-medium tracking-[-0.015em] text-ink">
        Something went wrong
      </h1>
      <p className="mt-2 max-w-sm text-sm text-ink-secondary">
        An unexpected error occurred while rendering this page. You can try
        again or return to your boards.
      </p>
      <div className="mt-6 flex items-center gap-2">
        <Link href="/board">
          <Button variant="secondary">My Boards</Button>
        </Link>
        <Button variant="primary" onClick={() => reset()}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Try again
        </Button>
      </div>
    </div>
  );
}
