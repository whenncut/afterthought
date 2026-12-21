import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginView } from "@/components/auth/login-view";
import { getOptionalServerUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Sign in",
};

const ERROR_MESSAGES: Record<string, string> = {
  access_denied: "Google sign-in was cancelled. Please try again.",
  oauth_failed: "Unable to complete Google sign-in. Please try again.",
  session_expired: "Your session expired. Please sign in again.",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const user = await getOptionalServerUser();
  if (user) {
    redirect("/board");
  }

  const params = await searchParams;
  const rawError = Array.isArray(params.error) ? params.error[0] : params.error;
  const errorMessage = rawError
    ? (ERROR_MESSAGES[rawError] ?? "Sign-in could not be completed. Please try again.")
    : null;

  return <LoginView errorMessage={errorMessage} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<LoginView />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
