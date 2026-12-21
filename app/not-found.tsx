import Link from "next/link";
import { BrandMark } from "@/components/layout/brand-mark";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 py-16 text-center">
      <BrandMark />
      <h1 className="mt-8 text-xl font-medium tracking-[-0.015em] text-ink">
        Page not found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-ink-secondary">
        The page you&apos;re looking for doesn&apos;t exist or may have moved.
      </p>
      <Link href="/board" className="mt-6">
        <Button variant="primary">Go to My Boards</Button>
      </Link>
    </div>
  );
}
