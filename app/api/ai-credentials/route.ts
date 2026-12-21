import { NextResponse } from "next/server";
import {
  configureAiCredentials,
  deleteAiCredentials,
  getAiCredentialStatus,
} from "@/services/ai-credentials.service";
import { requireAuthenticatedUser } from "@/services/auth.service";
import { apiErrorResponse, readJsonObject } from "@/lib/api-response";

export async function GET() {
  try {
    const { userId } = await requireAuthenticatedUser();
    return NextResponse.json(await getAiCredentialStatus(userId));
  } catch (error) {
    return apiErrorResponse(error);
  }
}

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

export async function DELETE() {
  try {
    const { userId } = await requireAuthenticatedUser();
    return NextResponse.json(await deleteAiCredentials(userId));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
