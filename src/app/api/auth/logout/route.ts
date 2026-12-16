import { NextRequest } from "next/server";
import { apiResponse } from "@/lib/server/api-response";
import {
  createGuestCookie,
  revokeSession,
  SESSION_COOKIE,
} from "@/lib/server/identity";

export async function POST(request: NextRequest) {
  revokeSession(request);
  const response = createGuestCookie(apiResponse({ success: true }));
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
