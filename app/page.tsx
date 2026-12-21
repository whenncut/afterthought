import { Suspense } from "react";
import { LandingView } from "@/components/landing/landing-view";
import { getOptionalServerUser } from "@/lib/auth/session";

const ERROR_MESSAGES: Record<string, string> = {
  access_denied: "Google sign-in was cancelled. Please try again.",
  oauth_failed: "Unable to complete Google sign-in. Please try again.",
  session_expired: "Your session expired. Please sign in again.",
};

async function RootContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const [user, params] = await Promise.all([
    getOptionalServerUser(),
    searchParams,
  ]);
  const rawError = Array.isArray(params.error) ? params.error[0] : params.error;
  const errorMessage = rawError
    ? (ERROR_MESSAGES[rawError] ??
      "Sign-in could not be completed. Please try again.")
    : null;

  return (
    <LandingView
      isAuthenticated={Boolean(user)}
      errorMessage={errorMessage}
    />
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<LandingView isAuthenticated={false} />}>
      <RootContent searchParams={searchParams} />
    </Suspense>
  );
}
