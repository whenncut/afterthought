import { NextResponse } from "next/server";

import { apiErrorResponse } from "@/lib/api-response";
import { requireAuthenticatedUser } from "@/services/auth.service";
import { getSlideImage } from "@/services/board.service";

type Context = { params: Promise<{ boardId: string; slideId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { userId } = await requireAuthenticatedUser();
    const { boardId, slideId } = await params;
    const image = await getSlideImage(userId, boardId, slideId);
    return new NextResponse(image.body, {
      headers: {
        "content-type": image.contentType,
        "cache-control": "private, no-store",
      },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
