import { NextResponse, type NextRequest } from "next/server";
import { unstable_rethrow } from "next/navigation";

export function apiResponse<T>(data: T, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function apiError(message: string, status: number) {
  return apiResponse({ error: message }, status);
}

export async function readJsonObject(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return null;
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function reportApiFailure(route: string, error: unknown) {
  unstable_rethrow(error);
  console.error(`${route} request failed.`, error);
  return apiError("The request could not be completed. Please try again.", 500);
}
