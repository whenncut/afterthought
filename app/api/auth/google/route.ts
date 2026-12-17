import { NextResponse } from "next/server";
import {
  oauthStateCookieOptions,
  startGoogleLogin,
} from "@/services/auth.service";

export async function GET() {
  const { state, url } = startGoogleLogin();
  const response = NextResponse.redirect(url);
  response.cookies.set("wb_oauth_state", state, oauthStateCookieOptions());
  return response;
}
