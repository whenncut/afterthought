"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, LogOut, RefreshCw } from "lucide-react";
import { api, getErrorMessage, isUnauthorizedError } from "@/lib/api/client";
import type { UserProfile } from "@/lib/types/api";
import { formatDate } from "@/lib/utils/format";
import { useAuthUser } from "@/components/layout/auth-context";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";

export function AccountView() {
  const router = useRouter();
  const toast = useToast();
  const initialUser = useAuthUser();

  const [user, setUser] = useState<UserProfile>(initialUser);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleUnauthorized = useCallback(() => {
    router.replace("/login?error=session_expired");
  }, [router]);

  const fetchProfile = useCallback(
    async (signal?: AbortSignal) => {
      setRefreshing(true);
      setLoadError(null);
      try {
        const data = await api.auth.me(signal);
        if (signal?.aborted) return;
        setUser(data.user);
      } catch (err) {
        if (signal?.aborted) return;
        if (isUnauthorizedError(err)) {
          handleUnauthorized();
          return;
        }
        setLoadError(
          getErrorMessage(err, "Unable to refresh account details."),
        );
      } finally {
        if (!signal?.aborted) setRefreshing(false);
      }
    },
    [handleUnauthorized],
  );

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    api.auth
      .me(controller.signal)
      .then((data) => {
        if (cancelled || controller.signal.aborted) return;
        setUser(data.user);
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;
        if (isUnauthorizedError(err)) {
          handleUnauthorized();
          return;
        }
        setLoadError(
          getErrorMessage(err, "Unable to refresh account details."),
        );
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [handleUnauthorized]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await api.auth.logout();
      router.replace("/login");
    } catch (err) {
      if (isUnauthorizedError(err)) {
        router.replace("/login");
        return;
      }
      toast.error(getErrorMessage(err, "Unable to sign out."));
      setSigningOut(false);
      setConfirmOpen(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col px-5 py-7 md:px-10 md:py-10">
      <header className="border-b border-border pb-6">
        <h1 className="text-[22px] font-medium tracking-[-0.02em] text-ink">
          Account
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Your signed-in profile and session.
        </p>
      </header>

      <div className="mt-7 space-y-6">
        {loadError ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-[8px] border border-danger-border bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{loadError}</span>
            </div>
            <Button
              size="sm"
              variant="secondary"
              loading={refreshing}
              onClick={() => void fetchProfile()}
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : null}

        <section className="overflow-hidden rounded-[10px] border border-border bg-surface">
          <dl className="divide-y divide-border">
            <div className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-xs font-medium text-ink-muted">Email</dt>
              <dd className="text-sm text-ink">{user.email}</dd>
            </div>
            <div className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-xs font-medium text-ink-muted">
                Account created
              </dt>
              <dd className="text-sm text-ink">
                <time dateTime={user.createdAt}>
                  {formatDate(user.createdAt)}
                </time>
              </dd>
            </div>
          </dl>
        </section>

        <section className="flex flex-col gap-3 rounded-[10px] border border-border bg-surface px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-medium text-ink">Sign out</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              End your active session on this browser.
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => setConfirmOpen(true)}
            disabled={signingOut}
            className="self-start sm:self-auto"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </Button>
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Sign out of Whiteboard?"
        description="You will need to sign in with Google again to access your boards."
        confirmLabel="Sign out"
        loading={signingOut}
        onConfirm={() => void handleSignOut()}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
