import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { database } from "@/lib/server/database";

export const SESSION_COOKIE = "shopsmart_session";
export const GUEST_COOKIE = "shopsmart_guest";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30;
const GUEST_DURATION_SECONDS = 60 * 60 * 24 * 365;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type PublicUser = {
  id: string;
  name: string;
  email: string;
};

export type RequestIdentity = {
  ownerId: string;
  user: PublicUser | null;
  guestId: string | null;
  shouldSetGuestCookie: boolean;
  shouldClearSessionCookie: boolean;
};

type UserRow = PublicUser;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function resolveIdentity(request: NextRequest): RequestIdentity {
  const sessionToken = request.cookies.get(SESSION_COOKIE)?.value;
  let shouldClearSessionCookie = false;

  if (sessionToken) {
    const session = database
      .prepare(`
        SELECT users.id, users.name, users.email
        FROM sessions
        JOIN users ON users.id = sessions.user_id
        WHERE sessions.token_hash = ? AND sessions.expires_at > ?
      `)
      .get(hashToken(sessionToken), Date.now()) as UserRow | undefined;

    if (session) {
      return {
        ownerId: `user:${session.id}`,
        user: session,
        guestId: null,
        shouldSetGuestCookie: false,
        shouldClearSessionCookie: false,
      };
    }

    database.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(sessionToken));
    shouldClearSessionCookie = true;
  }

  const cookieGuestId = request.cookies.get(GUEST_COOKIE)?.value;
  const validCookieGuestId = cookieGuestId && UUID_PATTERN.test(cookieGuestId)
    ? cookieGuestId
    : null;
  const guestId = validCookieGuestId ?? randomUUID();

  return {
    ownerId: `guest:${guestId}`,
    user: null,
    guestId,
    shouldSetGuestCookie: !validCookieGuestId,
    shouldClearSessionCookie,
  };
}

export function attachIdentityCookies(
  response: NextResponse,
  identity: RequestIdentity,
) {
  if (identity.shouldClearSessionCookie) {
    response.cookies.set(SESSION_COOKIE, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }
  if (identity.shouldSetGuestCookie && identity.guestId) {
    response.cookies.set(GUEST_COOKIE, identity.guestId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: GUEST_DURATION_SECONDS,
    });
  }
  return response;
}

export function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + SESSION_DURATION_SECONDS * 1000;
  database
    .prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .run(hashToken(token), userId, expiresAt);
  return { token, expiresAt };
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
  response.cookies.set(GUEST_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export function revokeSession(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    database.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
  }
}

export function createGuestCookie(response: NextResponse) {
  response.cookies.set(GUEST_COOKIE, randomUUID(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: GUEST_DURATION_SECONDS,
  });
  return response;
}
