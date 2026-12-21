import "server-only";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { userAiCredentials } from "@/db/schema";
import { BusinessError } from "@/lib/errors";
import { decryptSecret, encryptSecret } from "@/lib/security";

export async function configureAiCredentials(
  userId: string,
  provider: unknown,
  apiKey: unknown,
) {
  if (provider !== "gemini")
    throw new BusinessError("Unsupported AI provider", 400);
  if (
    typeof apiKey !== "string" ||
    apiKey.trim().length < 10 ||
    apiKey.length > 4096
  ) {
    throw new BusinessError("A valid Gemini API key is required", 400);
  }
  const encryptedApiKey = encryptSecret(apiKey.trim());
  await db
    .insert(userAiCredentials)
    .values({ userId, provider, encryptedApiKey })
    .onConflictDoUpdate({
      target: userAiCredentials.userId,
      set: { provider, encryptedApiKey, updatedAt: new Date() },
    });
  return { provider, configured: true };
}

export async function getAiCredentialForServer(userId: string) {
  const [credential] = await db
    .select({
      provider: userAiCredentials.provider,
      encryptedApiKey: userAiCredentials.encryptedApiKey,
    })
    .from(userAiCredentials)
    .where(eq(userAiCredentials.userId, userId))
    .limit(1);
  return credential
    ? {
        provider: credential.provider,
        apiKey: decryptSecret(credential.encryptedApiKey),
      }
    : null;
}

export async function getAiCredentialStatus(userId: string) {
  const [credential] = await db
    .select({ provider: userAiCredentials.provider })
    .from(userAiCredentials)
    .where(eq(userAiCredentials.userId, userId))
    .limit(1);
  return {
    configured: Boolean(credential),
    provider: credential?.provider ?? null,
  };
}

export async function deleteAiCredentials(userId: string) {
  await db
    .delete(userAiCredentials)
    .where(eq(userAiCredentials.userId, userId));
  return {
    configured: false,
    provider: null,
  };
}
