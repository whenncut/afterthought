import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (
    request.nextUrl.pathname === "/" &&
    request.cookies.get("wb_session")?.value
  ) {
    return NextResponse.redirect(new URL("/board", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/"],
};
