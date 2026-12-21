"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Home,
  LayoutGrid,
  LogOut,
  Search,
  Sparkles,
  User,
  X,
  User2Icon
} from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { useAuthUser } from "@/components/layout/auth-context";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { GitHubStarButton } from "@/components/ui/github-star-button";
import { useToast } from "@/components/ui/toast";
import { api, getErrorMessage, isUnauthorizedError } from "@/lib/api/client";
import { formatDate } from "@/lib/utils/format";

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = pathname === "/search" ? (searchParams.get("q") ?? "") : "";
  const user = useAuthUser();
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    if (pathname === "/search") {
      setSearchQuery(urlQuery);
    }
  }

  const searchInputRef = useRef<HTMLInputElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  // Close profile menu on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  // Press `/` anywhere outside inputs to focus the top search bar
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleSearchChange = (nextValue: string) => {
    setSearchQuery(nextValue);
    if (pathname === "/search") {
      const trimmed = nextValue.trim();
      if (!trimmed) {
        router.replace("/search");
      } else {
        const params = new URLSearchParams({ q: trimmed });
        router.replace(`/search?${params.toString()}`);
      }
    }
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      router.push("/search");
      return;
    }
    const params = new URLSearchParams({ q: trimmed });
    router.push(`/search?${params.toString()}`);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await api.auth.logout();
      router.replace("/");
    } catch (err) {
      if (isUnauthorizedError(err)) {
        router.replace("/");
        return;
      }
      toast.error(getErrorMessage(err, "Unable to sign out."));
      setSigningOut(false);
      setSignOutOpen(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Top bar: Brand left · Centered search · Profile menu right */}
      <header className="sticky top-0 z-30 shrink-0 bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2.5 px-4 py-3 md:grid md:h-20 md:grid-cols-[1fr_minmax(0,580px)_1fr] md:gap-4 md:px-8 md:py-0">
          {/* Left: Lockup Logo */}
          <div className="order-1 flex shrink-0 items-center justify-start">
            <Link
              href="/board"
              className="rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <BrandMark size="md" />
            </Link>
          </div>

          {/* Center on desktop, full-width second row on mobile: Search Bar */}
          <form
            role="search"
            onSubmit={handleSearchSubmit}
            className="relative order-3 flex w-full min-w-0 basis-full md:order-2 md:basis-auto"
          >
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              inputMode="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder="Search whiteboards, notes, and ideas..."
              maxLength={200}
              aria-label="Search whiteboards"
              className="h-10 w-full rounded-[10px] border border-border-strong/80 bg-surface pr-11 pl-10 text-sm text-ink shadow-[0_1px_2px_rgba(32,33,31,0.04)] placeholder:text-ink-muted transition-all focus:border-ink focus:shadow-[0_2px_10px_rgba(32,33,31,0.06)] focus:outline-none md:h-11"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  handleSearchChange("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[6px] text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-[5px] border border-border bg-canvas px-1.5 py-0.5 font-mono text-[10.5px] text-ink-muted sm:inline-block"
              >
                /
              </kbd>
            )}
          </form>

          {/* Right: About + GitHub Star + Profile Icon & Popover */}
          <div
            ref={menuContainerRef}
            className="relative order-2 flex shrink-0 items-center justify-end gap-2 md:order-3"
          >
            <Link
              href="/"
              className="hidden h-9 items-center rounded-[8px] px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink sm:inline-flex"
            >
              About
            </Link>
            <GitHubStarButton compact />
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Open profile menu"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? menuId : undefined}
              title={user.email}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border-strong bg-surface text-ink shadow-[0_1px_2px_rgba(32,33,31,0.04)] transition-colors hover:border-ink hover:bg-surface-muted"
            >
              <User2Icon className="h-4.5 w-4.5" strokeWidth={1.7} />
            </button>

            {menuOpen ? (
              <div
                id={menuId}
                role="menu"
                className="absolute top-full right-0 z-40 mt-2 w-64 overflow-hidden rounded-[10px] border border-border bg-surface shadow-[0_10px_30px_rgba(32,33,31,0.1)]"
              >
                <div className="border-b border-border px-3.5 py-3">
                  <p className="truncate text-xs font-medium text-ink">
                    {user.email}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    Joined {formatDate(user.createdAt)}
                  </p>
                </div>

                <div className="p-1.5">
                  <Link
                    href="/board"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
                  >
                    <LayoutGrid
                      className="h-3.5 w-3.5 text-ink-muted"
                      aria-hidden="true"
                    />
                    My Boards
                  </Link>
                  <Link
                    href="/"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
                  >
                    <Home
                      className="h-3.5 w-3.5 text-ink-muted"
                      aria-hidden="true"
                    />
                    Home &amp; Demo
                  </Link>
                  <Link
                    href="/settings/ai"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
                  >
                    <Sparkles
                      className="h-3.5 w-3.5 text-ink-muted"
                      aria-hidden="true"
                    />
                    AI Settings (Gemini Key)
                  </Link>
                  <Link
                    href="/settings/account"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
                  >
                    <User
                      className="h-3.5 w-3.5 text-ink-muted"
                      aria-hidden="true"
                    />
                    Account
                  </Link>
                </div>

                <div className="border-t border-border p-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setSignOutOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-left text-xs font-medium text-danger transition-colors hover:bg-danger-soft"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="flex min-w-0 flex-1 flex-col">{children}</main>

      <ConfirmDialog
        open={signOutOpen}
        title="Sign out of Afterthought?"
        description="You will need to sign in with Google again to access your boards."
        confirmLabel="Sign out"
        loading={signingOut}
        onConfirm={() => void handleSignOut()}
        onClose={() => setSignOutOpen(false)}
      />
    </div>
  );
}
