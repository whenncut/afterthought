import "server-only";

import { randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/db";
import { sessions, userSsoCredentials, users } from "@/db/schema";
import { BusinessError } from "@/lib/errors";
import { encryptSecret, hashSessionToken } from "@/lib/security";

const SESSION_COOKIE = "wb_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

export function sessionCookieName() {
  return SESSION_COOKIE;
}

export function sessionCookieOptions(expires?: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    ...(expires ? { expires } : { maxAge: SESSION_TTL_MS / 1000 }),
  };
}

export function oauthStateCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/api/auth/google/callback",
    maxAge: 10 * 60,
  };
}

export function startGoogleLogin() {
  const state = randomBytes(32).toString("base64url");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: requiredEnv("GOOGLE_CLIENT_ID"),
    redirect_uri: requiredEnv("GOOGLE_REDIRECT_URI"),
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "offline",
    include_granted_scopes: "true",
  }).toString();
  return { state, url: url.toString() };
}

type GoogleTokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
};

type GoogleProfile = {
  sub?: string;
  email?: string;
  email_verified?: boolean;
};

export async function completeGoogleLogin(code: string, returnedState: string) {
  const cookieStore = await cookies();
  const storedState = cookieStore.get("wb_oauth_state")?.value;
  cookieStore.delete("wb_oauth_state");
  if (
    !storedState ||
    storedState.length !== returnedState.length ||
    !timingSafeEqual(Buffer.from(storedState), Buffer.from(returnedState))
  ) {
    throw new BusinessError("Invalid OAuth state", 400);
  }

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: requiredEnv("GOOGLE_CLIENT_ID"),
      client_secret: requiredEnv("GOOGLE_CLIENT_SECRET"),
      redirect_uri: requiredEnv("GOOGLE_REDIRECT_URI"),
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  const tokens = (await tokenResponse.json()) as GoogleTokenResponse;
  if (!tokenResponse.ok || !tokens.access_token) {
    throw new BusinessError("Google sign-in could not be completed", 401);
  }

  const profileResponse = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: { authorization: `Bearer ${tokens.access_token}` },
      cache: "no-store",
    },
  );
  const profile = (await profileResponse.json()) as GoogleProfile;
  if (
    !profileResponse.ok ||
    !profile.sub ||
    !profile.email ||
    profile.email_verified !== true
  ) {
    throw new BusinessError("Google did not return a verified email", 401);
  }

  const now = new Date();
  const accessTokenExpiresAt = tokens.expires_in
    ? new Date(now.getTime() + tokens.expires_in * 1000)
    : null;
  const userId = await db.transaction(async (tx) => {
    const identity = await tx
      .select({
        userId: userSsoCredentials.userId,
        refresh: userSsoCredentials.refreshTokenEncrypted,
      })
      .from(userSsoCredentials)
      .where(
        and(
          eq(userSsoCredentials.provider, "google"),
          eq(userSsoCredentials.providerUserId, profile.sub!),
        ),
      )
      .limit(1);

    let userId = identity[0]?.userId;
    if (!userId) {
      const existingUser = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, profile.email!))
        .limit(1);
      userId = existingUser[0]?.id;
      if (!userId) {
        const [createdUser] = await tx
          .insert(users)
          .values({ email: profile.email! })
          .returning({ id: users.id });
        userId = createdUser.id;
      }
    }

    const values = {
      userId,
      provider: "google",
      providerUserId: profile.sub!,
      accessTokenEncrypted: encryptSecret(tokens.access_token!),
      refreshTokenEncrypted: tokens.refresh_token
        ? encryptSecret(tokens.refresh_token)
        : (identity[0]?.refresh ?? null),
      accessTokenExpiresAt,
      updatedAt: now,
    };
    if (identity[0]) {
      await tx
        .update(userSsoCredentials)
        .set(values)
        .where(
          and(
            eq(userSsoCredentials.provider, "google"),
            eq(userSsoCredentials.providerUserId, profile.sub!),
          ),
        );
    } else {
      await tx.insert(userSsoCredentials).values(values);
    }
    return userId;
  });

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(sessions).values({
    userId,
    sessionTokenHash: hashSessionToken(token),
    expiresAt,
  });
  return { token, expiresAt };
}

export async function requireAuthenticatedUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) throw new BusinessError("Authentication required", 401);
  const now = new Date();
  const tokenHash = hashSessionToken(token);
  const [session] = await db
    .select({ userId: sessions.userId })
    .from(sessions)
    .where(
      and(
        eq(sessions.sessionTokenHash, tokenHash),
        gt(sessions.expiresAt, now),
      ),
    )
    .limit(1);
  if (!session) throw new BusinessError("Authentication required", 401);
  await db
    .update(sessions)
    .set({ lastSeenAt: now })
    .where(eq(sessions.sessionTokenHash, tokenHash));
  return { userId: session.userId, token };
}

export async function getCurrentUser(userId: string) {
  const [user] = await db
    .select({ id: users.id, email: users.email, createdAt: users.createdAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) throw new BusinessError("User not found", 404);
  return user;
}

export async function logout(token: string) {
  await db
    .delete(sessions)
    .where(eq(sessions.sessionTokenHash, hashSessionToken(token)));
}
