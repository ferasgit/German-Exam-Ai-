import { SignJWT, jwtVerify } from "jose";
import { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "fay_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type SessionRole = "admin" | "director" | "examiner" | "student";

export interface SessionPayload {
  userId: string;
  email?: string;
  role: SessionRole;
  instituteId: string | null;
}

const VALID_ROLES: readonly SessionRole[] = [
  "admin",
  "director",
  "examiner",
  "student",
];

function getJwtSecret() {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || "fallback_dev_secret_change_me"
  );
}

export function getSessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(
    SESSION_COOKIE_NAME,
    token,
    getSessionCookieOptions(SESSION_MAX_AGE_SECONDS)
  );
  return response;
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...getSessionCookieOptions(0),
    expires: new Date(0),
  });
  return response;
}

export async function signSessionToken(payload: SessionPayload) {
  const normalizedPayload: SessionPayload = {
    userId: payload.userId,
    role: payload.role,
    instituteId: payload.instituteId ?? null,
    ...(payload.email ? { email: payload.email } : {}),
  };

  return await new SignJWT({ ...normalizedPayload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const userId = typeof payload.userId === "string" ? payload.userId : null;
    const role = typeof payload.role === "string" ? payload.role : null;

    if (!userId || !role || !VALID_ROLES.includes(role as SessionRole)) {
      return null;
    }

    return {
      userId,
      role: role as SessionRole,
      instituteId:
        typeof payload.instituteId === "string" ? payload.instituteId : null,
      ...(typeof payload.email === "string" ? { email: payload.email } : {}),
    };
  } catch {
    return null;
  }
}