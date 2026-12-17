import { NextResponse } from "next/server";
import {
  logout,
  requireAuthenticatedUser,
  sessionCookieName,
  sessionCookieOptions,
} from "@/services/auth.service";
import { apiErrorResponse } from "@/lib/api-response";

export async function POST() {
  try {
    const { token } = await requireAuthenticatedUser();
    await logout(token);
    const response = NextResponse.json({ loggedOut: true });
    response.cookies.set(
      sessionCookieName(),
      "",
      sessionCookieOptions(new Date(0)),
    );
    return response;
  } catch (error) {
    return apiErrorResponse(error);
  }
}
