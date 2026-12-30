import { SignJWT, jwtVerify } from "jose";
import type { UserRole } from "./types";

export const AUTH_COOKIE_NAME = "edmo360_token";

export interface JWTPayload {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === "production"
      ? ""
      : "edmo360-dev-only-jwt-secret-change-in-production");

  if (!secret || secret.length < 16) {
    throw new Error(
      "JWT_SECRET environment variable must be set (minimum 16 characters)."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signAuthToken(payload: JWTPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecretKey());
}

export async function verifyAuthToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      (payload.role !== "marketing" && payload.role !== "admissions_advisor")
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
  } catch {
    return null;
  }
}
