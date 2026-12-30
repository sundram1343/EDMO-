import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifyAuthToken, type JWTPayload } from "./jwt";
import type { UserRole } from "./types";

export { AUTH_COOKIE_NAME, signAuthToken, verifyAuthToken, type JWTPayload } from "./jwt";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function getSessionUser(request?: Request): Promise<JWTPayload | null> {
  let token: string | undefined;

  if (request) {
    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    }
    if (!token) {
      const cookieHeader = request.headers.get("cookie") || "";
      const match = cookieHeader
        .split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`));
      if (match) {
        token = decodeURIComponent(match.slice(AUTH_COOKIE_NAME.length + 1));
      }
    }
  } else {
    const cookieStore = await cookies();
    token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  }

  if (!token) return null;
  return verifyAuthToken(token);
}

export type AuthGuardResult =
  | { user: JWTPayload; errorResponse: null }
  | { user: null; errorResponse: NextResponse };

export function evaluateRoleAuthorization(
  user: JWTPayload | null,
  allowedRoles?: UserRole[]
): { ok: true } | { ok: false; status: 401 | 403; error: string } {
  if (!user) {
    return { ok: false, status: 401, error: "Authentication required. Please sign in." };
  }
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return {
      ok: false,
      status: 403,
      error: "Access denied. Your role does not have permission for this action.",
    };
  }
  return { ok: true };
}

export async function requireAuth(
  request: Request,
  allowedRoles?: UserRole[]
): Promise<AuthGuardResult> {
  const user = await getSessionUser(request);
  const check = evaluateRoleAuthorization(user, allowedRoles);
  if (!check.ok) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: check.error }, { status: check.status }),
    };
  }
  return { user: user!, errorResponse: null };
}

export function setAuthCookie(response: NextResponse, token: string): void {
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24, // 24 hours
  });
}

export function clearAuthCookie(response: NextResponse): void {
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
