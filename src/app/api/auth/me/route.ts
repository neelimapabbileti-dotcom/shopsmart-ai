import { NextRequest } from "next/server";
import { apiResponse, reportApiFailure } from "@/lib/server/api-response";
import { attachIdentityCookies, resolveIdentity } from "@/lib/server/identity";

export async function GET(request: NextRequest) {
  try {
    const identity = resolveIdentity(request);
    return attachIdentityCookies(
      apiResponse({ user: identity.user }),
      identity,
    );
  } catch (error) {
    return reportApiFailure("/api/auth/me GET", error);
  }
}
