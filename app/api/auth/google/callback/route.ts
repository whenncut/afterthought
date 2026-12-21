import { NextRequest, NextResponse } from "next/server";
import {
  completeGoogleLogin,
  sessionCookieName,
  sessionCookieOptions,
} from "@/services/auth.service";

function safeErrorCode(error: unknown) {
  if (!error || typeof error !== "object" || !("code" in error)) {
    return undefined;
  }
  return typeof error.code === "string" ? error.code : undefined;
}

export async function GET(request: NextRequest) {
  try {
    const oauthError = request.nextUrl.searchParams.get("error");
    if (oauthError) {
      const codeParam =
        oauthError === "access_denied" ? "access_denied" : "oauth_failed";
      return NextResponse.redirect(
        new URL(`/login?error=${codeParam}`, request.url),
      );
    }

    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    if (!code || !state) {
      return NextResponse.redirect(
        new URL("/login?error=oauth_failed", request.url),
      );
    }
    const session = await completeGoogleLogin(code, state);
    const response = NextResponse.redirect(new URL("/board", request.url));
    response.cookies.set(
      sessionCookieName(),
      session.token,
      sessionCookieOptions(session.expiresAt),
    );
    return response;
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined;
    console.error("Google OAuth callback failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: safeErrorCode(error),
      causeName: cause instanceof Error ? cause.name : undefined,
      causeCode: safeErrorCode(cause),
    });
    return NextResponse.redirect(
      new URL("/login?error=oauth_failed", request.url),
    );
  }
}
