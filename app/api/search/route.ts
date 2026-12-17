import { NextResponse } from "next/server";

import { apiErrorResponse } from "@/lib/api-response";
import { BusinessError } from "@/lib/errors";
import { requireAuthenticatedUser } from "@/services/auth.service";
import { searchKnowledge } from "@/services/board.service";

export async function GET(request: Request) {
  try {
    const { userId } = await requireAuthenticatedUser();
    const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
    if (!query || query.length > 200) {
      throw new BusinessError(
        "Search query must be between 1 and 200 characters",
        400,
      );
    }
    return NextResponse.json({ results: await searchKnowledge(userId, query) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
