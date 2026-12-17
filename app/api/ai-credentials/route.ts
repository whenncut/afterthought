import { NextResponse } from "next/server";
import { configureAiCredentials } from "@/services/ai-credentials.service";
import { requireAuthenticatedUser } from "@/services/auth.service";
import { apiErrorResponse, readJsonObject } from "@/lib/api-response";

export async function PUT(request: Request) {
  try {
    const { userId } = await requireAuthenticatedUser();
    const body = await readJsonObject(request);
    const result = await configureAiCredentials(
      userId,
      body.provider,
      body.apiKey,
    );
    return NextResponse.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
