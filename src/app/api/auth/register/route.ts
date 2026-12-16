import { randomBytes, randomUUID, scrypt } from "node:crypto";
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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_HASH_BYTES = 64;

function hashPassword(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, PASSWORD_HASH_BYTES, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

function isDuplicateEmailError(error: unknown) {
  return error instanceof Error && error.message.includes("UNIQUE constraint failed: users.email");
}

export async function POST(request: NextRequest) {
  const body = await readJsonObject(request);
  if (!body) return apiError("A valid JSON request body is required.", 400);

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (name.length < 1 || name.length > 80) {
    return apiError("Name must contain between 1 and 80 characters.", 400);
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return apiError("Enter a valid email address.", 400);
  }
  if (password.length < 8 || password.length > 128) {
    return apiError("Password must contain between 8 and 128 characters.", 400);
  }

  if (database.prepare("SELECT id FROM users WHERE email = ?").get(email)) {
    return apiError("An account with that email already exists.", 409);
  }

  try {
    const id = randomUUID();
    const salt = randomBytes(16);
    const passwordHash = await hashPassword(password, salt);
    database.prepare(`
      INSERT INTO users (id, name, email, password_salt, password_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, name, email, salt.toString("hex"), passwordHash.toString("hex"), Date.now());

    const identity = resolveIdentity(request);
    mergeGuestData(identity.guestId, id);
    const { token } = createSession(id);
    const user: PublicUser = { id, name, email };
    return setSessionCookie(apiResponse({ user }, 201), token);
  } catch (error) {
    if (isDuplicateEmailError(error)) {
      return apiError("An account with that email already exists.", 409);
    }
    return reportApiFailure("/api/auth/register POST", error);
  }
}
