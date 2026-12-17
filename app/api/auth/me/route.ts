import { NextResponse } from "next/server";

import { apiErrorResponse } from "@/lib/api-response";
import {
  getCurrentUser,
  requireAuthenticatedUser,
} from "@/services/auth.service";

export async function GET() {
  try {
    const { userId } = await requireAuthenticatedUser();
    const user = await getCurrentUser(userId);
    return NextResponse.json({ user });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
