import "server-only";

import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { hashSessionToken } from "@/lib/security";
import type { UserProfile } from "@/lib/types/api";
import { sessionCookieName } from "@/services/auth.service";

/**
 * Read-only session lookup for Server Components.
 * Returns null if missing, expired, or invalid.
 */
export async function getOptionalServerUser(): Promise<UserProfile | null> {
  const token = (await cookies()).get(sessionCookieName())?.value;
  if (!token) return null;

  const tokenHash = hashSessionToken(token);
  const now = new Date();
  const [row] = await db
    .select({
      id: users.id,
      email: users.email,
      createdAt: users.createdAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.sessionTokenHash, tokenHash),
        gt(sessions.expiresAt, now),
      ),
    )
    .limit(1);

  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    createdAt: row.createdAt.toISOString(),
  };
}
