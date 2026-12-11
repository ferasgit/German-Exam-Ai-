import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "fallback_dev_secret_change_me"
);

export const SESSION_COOKIE_NAME = "fay_session";

export interface SessionPayload {
  userId: string;
  email: string;
  role: "admin" | "director" | "examiner" | "student";
  instituteId?: string | null;
}

export async function signSessionToken(payload: SessionPayload) {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifySessionToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}