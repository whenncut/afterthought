import { NextRequest, NextResponse } from "next/server";
import {
  completeGoogleLogin,
  sessionCookieName,
  sessionCookieOptions,
} from "@/services/auth.service";
import { apiErrorResponse } from "@/lib/api-response";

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
    return apiErrorResponse(error);
  }
}
