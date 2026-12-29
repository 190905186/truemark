import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export function proxy(request: NextRequest) {
  if (request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: cors });
  }
  const response = NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/")) {
    Object.entries(cors).forEach(([key, value]) => response.headers.set(key, value));
  }
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
