import { NextResponse } from "next/server";
import { addSlide } from "@/services/board.service";
import { requireAuthenticatedUser } from "@/services/auth.service";
import { apiErrorResponse } from "@/lib/api-response";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/boards/[boardId]/slides">,
) {
  try {
    const { userId } = await requireAuthenticatedUser();
    const { boardId } = await params;
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Request must be multipart form data" },
        { status: 400 },
      );
    }
    const value = formData.get("image");
    const file =
      typeof value === "object" && value !== null && "arrayBuffer" in value
        ? (value as File)
        : null;
    const slide = await addSlide(userId, boardId, file);
    return NextResponse.json({ slide }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
