import { NextResponse } from "next/server";

import { apiErrorResponse } from "@/lib/api-response";
import { requireAuthenticatedUser } from "@/services/auth.service";
import { deleteBoard, getBoard } from "@/services/board.service";

type Context = { params: Promise<{ boardId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { userId } = await requireAuthenticatedUser();
    const { boardId } = await params;
    return NextResponse.json({ board: await getBoard(userId, boardId) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { userId } = await requireAuthenticatedUser();
    const { boardId } = await params;
    await deleteBoard(userId, boardId);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
