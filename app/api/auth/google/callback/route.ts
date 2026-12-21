import { NextRequest, NextResponse } from "next/server";
import {
  completeGoogleLogin,
  sessionCookieName,
  sessionCookieOptions,
} from "@/services/auth.service";
import { apiErrorResponse } from "@/lib/api-response";

function safeErrorCode(error: unknown) {
  if (!error || typeof error !== "object" || !("code" in error)) {
    return undefined;
  }
  return typeof error.code === "string" ? error.code : undefined;
}

export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    if (!code || !state) {
      return NextResponse.json(
        { error: "Missing OAuth code or state" },
        { status: 400 },
      );
    }
    const session = await completeGoogleLogin(code, state);
    const response = NextResponse.redirect(new URL("/", request.url));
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
    return apiErrorResponse(error);
  }
}
