import { NextResponse } from "next/server";

import { apiErrorResponse } from "@/lib/api-response";
import { requireAuthenticatedUser } from "@/services/auth.service";
import { deleteSlide } from "@/services/board.service";

type Context = { params: Promise<{ boardId: string; slideId: string }> };

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { userId } = await requireAuthenticatedUser();
    const { boardId, slideId } = await params;
    await deleteSlide(userId, boardId, slideId);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
