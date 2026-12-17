import { NextResponse } from "next/server";
import { createBoard, listBoards } from "@/services/board.service";
import { requireAuthenticatedUser } from "@/services/auth.service";
import { apiErrorResponse, readJsonObject } from "@/lib/api-response";

export async function GET() {
  try {
    const { userId } = await requireAuthenticatedUser();
    return NextResponse.json({ boards: await listBoards(userId) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { userId } = await requireAuthenticatedUser();
    const body = await readJsonObject(request);
    const board = await createBoard(userId, body.name);
    return NextResponse.json({ board }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
