
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { api, getErrorMessage, isUnauthorizedError } from "@/lib/api/client";
import type { AiCredentialStatus } from "@/lib/types/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";

const GOOGLE_AI_STUDIO_URL = "https://aistudio.google.com/apikey";

const MIN_KEY_LENGTH = 10;
const MAX_KEY_LENGTH = 4096;

export function AiSettingsView() {
  const router = useRouter();
  const toast = useToast();

  const [status, setStatus] = useState<AiCredentialStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [provider, setProvider] = useState<"gemini">("gemini");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleUnauthorized = useCallback(() => {
    router.replace("/?error=session_expired");
  }, [router]);

  const fetchStatus = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setLoadError(null);

      try {
        const data = await api.aiCredentials.status(signal);
        if (signal?.aborted) return;

        setStatus(data);
        setLoading(false);
      } catch (err) {
        if (signal?.aborted) return;

        if (isUnauthorizedError(err)) {
          handleUnauthorized();
          return;
        }

        setLoadError(
          getErrorMessage(err, "Unable to load AI credential status.")
        );
        setLoading(false);
      }
    },
    [handleUnauthorized]
  );

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    api.aiCredentials
      .status(controller.signal)
      .then((data) => {
        if (cancelled || controller.signal.aborted) return;

        setStatus(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;

        if (isUnauthorizedError(err)) {
          handleUnauthorized();
          return;
        }

        setLoadError(
          getErrorMessage(err, "Unable to load AI credential status.")
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [handleUnauthorized]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = apiKey.trim();

    if (trimmed.length < MIN_KEY_LENGTH) {
      setFormError("Enter a valid Gemini API key (at least 10 characters).");
      return;
    }

    if (apiKey.length > MAX_KEY_LENGTH) {
      setFormError("API key is too long.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      const result = await api.aiCredentials.configure(provider, trimmed);

      setStatus({
        configured: result.configured,
        provider: result.provider,
      });

      setApiKey("");
      setShowKey(false);
      toast.success("Gemini API key saved.");
    } catch (err) {
      if (isUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }

      setFormError(getErrorMessage(err, "Unable to save API key."));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteKey = async () => {
    setDeleting(true);

    try {
      const nextStatus = await api.aiCredentials.remove();

      setStatus(nextStatus);
      setApiKey("");
      setShowKey(false);
      setFormError(null);
      setDeleteOpen(false);

      toast.success("Gemini API key removed.");
    } catch (err) {
      if (isUnauthorizedError(err)) {
        handleUnauthorized();
        return;
      }

      toast.error(getErrorMessage(err, "Unable to remove API key."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-5 py-7 md:px-8 md:py-10">
      <header className="border-b border-border pb-6">
        <h1 className="text-[22px] font-medium tracking-[-0.02em] text-ink">
          AI Settings
        </h1>

        <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
          Bring your own API key (BYOK) to transcribe and structure your
          whiteboard photographs.
        </p>
      </header>

      <div className="mt-7">
        {loading ? (
          <div className="space-y-4 rounded-[10px] border border-border bg-surface p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-72" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-9 w-28" />
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-3 rounded-[10px] border border-border bg-surface p-6"
          >
            <div className="flex items-start gap-2.5 text-sm text-danger">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{loadError}</span>
            </div>

            <Button
              size="sm"
              variant="secondary"
              onClick={() => void fetchStatus()}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">

            {/* LEFT: API KEY CONFIGURATION */}
            <div className="min-w-0 space-y-5">
              {!status?.configured && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-[8px] border border-warning-border bg-warning-soft px-4 py-3 text-sm text-warning"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <p className="leading-relaxed">
                    No AI provider is configured yet. Add your Gemini API key
                    below before uploading slides so whiteboard transcription
                    can run.
                  </p>
                </div>
              )}

              <section className="rounded-[10px] border border-border bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                  <h2 className="text-sm font-medium text-ink">
                    Transcription provider
                  </h2>

                  {status?.configured ? (
                    <Badge tone="accent">
                      <CheckCircle2
                        className="h-3 w-3"
                        aria-hidden="true"
                      />
                      Configured ({status.provider ?? "gemini"})
                    </Badge>
                  ) : (
                    <Badge tone="neutral">Not configured</Badge>
                  )}
                </div>

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="space-y-5 p-6"
                >
                  <div className="space-y-1.5">
                    <label
                      htmlFor="ai-provider"
                      className="block text-xs font-medium text-ink"
                    >
                      Provider
                    </label>

                    <select
                      id="ai-provider"
                      value={provider}
                      onChange={(event) =>
                        setProvider(event.target.value as "gemini")
                      }
                      disabled={saving}
                      className="h-10 w-full rounded-[8px] border border-border-strong bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none disabled:opacity-60"
                    >
                      <option value="gemini">Google Gemini</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="gemini-api-key"
                      className="block text-xs font-medium text-ink"
                    >
                      {status?.configured
                        ? "Replace Gemini API key"
                        : "Gemini API key"}
                    </label>

                    <div className="relative">
                      <input
                        id="gemini-api-key"
                        type={showKey ? "text" : "password"}
                        value={apiKey}
                        onChange={(event) => {
                          setApiKey(event.target.value);
                          if (formError) setFormError(null);
                        }}
                        placeholder={
                          status?.configured
                            ? "Enter a new key to replace the saved one"
                            : "Paste your Gemini API key"
                        }
                        autoComplete="off"
                        spellCheck={false}
                        disabled={saving}
                        aria-invalid={formError ? "true" : undefined}
                        aria-describedby={
                          formError
                            ? "gemini-key-error"
                            : "gemini-key-help"
                        }
                        className="h-10 w-full rounded-[8px] border border-border-strong bg-surface pr-10 pl-3 font-mono text-sm text-ink placeholder:font-sans placeholder:text-ink-muted focus:border-accent focus:outline-none disabled:opacity-60"
                      />

                      <button
                        type="button"
                        onClick={() => setShowKey((prev) => !prev)}
                        aria-label={showKey ? "Hide API key" : "Show API key"}
                        aria-pressed={showKey}
                        className="absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[6px] text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                      >
                        {showKey ? (
                          <EyeOff
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        ) : (
                          <Eye
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>

                    {formError ? (
                      <p
                        id="gemini-key-error"
                        role="alert"
                        className="text-xs text-danger"
                      >
                        {formError}
                      </p>
                    ) : (
                      <p
                        id="gemini-key-help"
                        className="text-xs text-ink-muted"
                      >
                        Saving a new key replaces the current one.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {status?.configured ? (
                      <Button
                        type="button"
                        variant="dangerOutline"
                        size="sm"
                        disabled={saving || deleting}
                        onClick={() => setDeleteOpen(true)}
                      >
                        <Trash2
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Remove key
                      </Button>
                    ) : (
                      <span />
                    )}

                    <Button
                      type="submit"
                      variant="primary"
                      loading={saving}
                      disabled={deleting}
                    >
                      {status?.configured ? "Update key" : "Save key"}
                    </Button>
                  </div>
                </form>
              </section>
            </div>

            {/* RIGHT: COLLAPSIBLE API KEY SETUP GUIDE */}
            <section className="min-w-0 overflow-hidden rounded-[10px] border border-border bg-surface">
              <CollapsibleSection
                title="How to get a Gemini API key"
                defaultOpen={true}
                action={
                  <a
                    href={GOOGLE_AI_STUDIO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
                  >
                    <span>Google AI Studio</span>
                    <ExternalLink
                      className="h-3 w-3 text-ink-muted"
                      aria-hidden="true"
                    />
                  </a>
                }
              >
                <div className="space-y-4">
                  <ol className="space-y-3 text-sm text-ink-secondary">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-canvas text-[11px] font-medium text-ink">
                        1
                      </span>

                      <span>
                        Open{" "}
                        <a
                          href={GOOGLE_AI_STUDIO_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-ink underline decoration-border-strong underline-offset-3 hover:decoration-ink"
                        >
                          Google AI Studio
                        </a>{" "}
                        and sign in with your Google account.
                      </span>
                    </li>

                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-canvas text-[11px] font-medium text-ink">
                        2
                      </span>

                      <span>
                        Click{" "}
                        <strong className="font-medium text-ink">
                          Create API key
                        </strong>{" "}
                        (select or create a project if prompted).
                      </span>
                    </li>

                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-canvas text-[11px] font-medium text-ink">
                        3
                      </span>

                      <span>
                        Copy the key and paste it into the field on the left.
                      </span>
                    </li>
                  </ol>
                </div>
              </CollapsibleSection>
            </section>

            {/* FULL-WIDTH WALKTHROUGH VIDEO: BOTH COLUMNS */}
            <section className="col-span-1 min-w-0 overflow-hidden rounded-[10px] border border-border bg-surface lg:col-span-2">
              <div className="border-b border-border px-6 py-4">
                <h2 className="text-sm font-medium text-ink">
                  Gemini API Key Setup Walkthrough
                </h2>
              </div>

              <div className="w-full bg-black">
                <video
                  className="block aspect-video w-full object-contain"
                  autoPlay muted loop playsInline
                  preload="metadata"
                >
                  <source
                    src="/screencast_blurred.mp4"
                    type="video/mp4"
                  />
                </video>
              </div>
            </section>

          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Remove Gemini API key?"
        description="Slide uploads and transcription retries will require adding a new key. Your existing boards and transcriptions will remain intact."
        confirmLabel="Remove key"
        destructive
        loading={deleting}
        onConfirm={() => void handleDeleteKey()}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  );
}
