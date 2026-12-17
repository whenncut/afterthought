import { NextResponse } from "next/server";
import { BusinessError } from "@/lib/errors";

export function apiErrorResponse(error: unknown) {
  if (error instanceof BusinessError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export async function readJsonObject(request: Request) {
  let value: unknown;
  try {
    value = await request.json();
  } catch {
    throw new BusinessError("Request body must be valid JSON", 400);
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new BusinessError("Request body must be a JSON object", 400);
  }
  return value as Record<string, unknown>;
}
