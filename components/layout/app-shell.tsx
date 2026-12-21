"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Menu,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { useAuthUser } from "@/components/layout/auth-context";
import { cn } from "@/lib/utils/format";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutGrid;
  isActive: (pathname: string) => boolean;
};

const primaryNav: NavItem[] = [
  {
    href: "/",
    label: "My Boards",
    icon: LayoutGrid,
    isActive: (pathname) => pathname === "/" || pathname.startsWith("/boards/"),
  },
  {
    href: "/search",
    label: "Search",
    icon: Search,
    isActive: (pathname) => pathname.startsWith("/search"),
  },
];

const settingsNav: NavItem[] = [
  {
    href: "/settings/ai",
    label: "AI Settings",
    icon: Sparkles,
    isActive: (pathname) => pathname.startsWith("/settings/ai"),
  },
  {
    href: "/settings/account",
    label: "Account",
    icon: User,
    isActive: (pathname) => pathname.startsWith("/settings/account"),
  },
];

function SidebarContent({
  pathname,
  email,
  onNavigate,
}: {
  pathname: string;
  email: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center px-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <BrandMark />
        </Link>
      </div>

      <nav
        aria-label="Primary navigation"
        className="flex flex-1 flex-col gap-6 px-3 py-3"
      >
        <div className="flex flex-col gap-0.5">
          {primaryNav.map((item) => {
            const active = item.isActive(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-[13.5px] font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-ink-secondary hover:bg-surface-muted hover:text-ink",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="px-2.5 pb-1.5 text-[11px] font-medium tracking-[0.04em] text-ink-muted uppercase">
            Settings
          </span>
          {settingsNav.map((item) => {
            const active = item.isActive(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-[13.5px] font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-ink-secondary hover:bg-surface-muted hover:text-ink",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="border-t border-border p-3">
        <Link
          href="/settings/account"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-[7px] px-2 py-1.5 transition-colors hover:bg-surface-muted"
          title={email}
        >
          <span
            aria-hidden="true"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted text-[11px] font-medium text-ink-secondary uppercase"
          >
            {email.charAt(0)}
          </span>
          <span className="min-w-0 flex-1 truncate text-xs text-ink-secondary">
            {email}
          </span>
        </Link>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const user = useAuthUser();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [drawerOpen]);

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop persistent sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 border-r border-border bg-surface md:block">
        <SidebarContent pathname={pathname} email={user.email} />
      </aside>

      {/* Mobile navigation drawer */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-40 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-ink/25"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[264px] max-w-[82vw] flex-col border-r border-border bg-surface">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-[6px] text-ink-muted hover:bg-surface-muted hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <SidebarContent
              pathname={pathname}
              email={user.email}
              onNavigate={() => setDrawerOpen(false)}
            />
          </aside>
        </div>
      ) : null}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top header */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-surface px-4 md:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="flex h-8 w-8 items-center justify-center rounded-[6px] text-ink-secondary hover:bg-surface-muted hover:text-ink"
            >
              <Menu className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
            <Link href="/" className="rounded-[6px]">
              <BrandMark />
            </Link>
          </div>
          <Link
            href="/search"
            aria-label="Search boards"
            className="flex h-8 w-8 items-center justify-center rounded-[6px] text-ink-secondary hover:bg-surface-muted hover:text-ink"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </Link>
        </header>

        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}
