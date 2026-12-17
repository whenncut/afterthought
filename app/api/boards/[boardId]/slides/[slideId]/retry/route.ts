import { NextResponse } from "next/server";

import { apiErrorResponse } from "@/lib/api-response";
import { requireAuthenticatedUser } from "@/services/auth.service";
import { retrySlideProcessing } from "@/services/board.service";

type Context = { params: Promise<{ boardId: string; slideId: string }> };

export async function POST(_request: Request, { params }: Context) {
  try {
    const { userId } = await requireAuthenticatedUser();
    const { boardId, slideId } = await params;
    const slide = await retrySlideProcessing(userId, boardId, slideId);
    return NextResponse.json({ slide });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
