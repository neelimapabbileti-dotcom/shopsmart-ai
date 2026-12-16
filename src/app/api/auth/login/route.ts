import { scrypt, timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import { apiError, apiResponse, readJsonObject, reportApiFailure } from "@/lib/server/api-response";
import { database } from "@/lib/server/database";
import {
  createSession,
  resolveIdentity,
  setSessionCookie,
  type PublicUser,
} from "@/lib/server/identity";
import { mergeGuestData } from "@/lib/server/shop-store";

const PASSWORD_HASH_BYTES = 64;

type UserCredentialRow = PublicUser & {
  password_salt: string;
  password_hash: string;
};

function hashPassword(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, PASSWORD_HASH_BYTES, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

export async function POST(request: NextRequest) {
  const body = await readJsonObject(request);
  if (!body) return apiError("A valid JSON request body is required.", 400);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || password.length < 1 || password.length > 128) {
    return apiError("Email and password are required.", 400);
  }

  try {
    const user = database
      .prepare(`
        SELECT id, name, email, password_salt, password_hash
        FROM users WHERE email = ?
      `)
      .get(email) as UserCredentialRow | undefined;
    const salt = user ? Buffer.from(user.password_salt, "hex") : Buffer.alloc(16);
    const expectedHash = user
      ? Buffer.from(user.password_hash, "hex")
      : Buffer.alloc(PASSWORD_HASH_BYTES);
    const actualHash = await hashPassword(password, salt);
    const validPassword =
      expectedHash.length === actualHash.length &&
      timingSafeEqual(expectedHash, actualHash);

    if (!user || !validPassword) {
      return apiError("Invalid email or password.", 401);
    }

    const identity = resolveIdentity(request);
    mergeGuestData(identity.guestId, user.id);
    const { token } = createSession(user.id);
    const publicUser: PublicUser = { id: user.id, name: user.name, email: user.email };
    return setSessionCookie(apiResponse({ user: publicUser }), token);
  } catch (error) {
    return reportApiFailure("/api/auth/login POST", error);
  }
}
