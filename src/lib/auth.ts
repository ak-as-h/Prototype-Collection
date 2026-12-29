import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "./supabase/server";
import { isSupabaseConfigured } from "./utils";
import type { AdminUser } from "./types";

const LOCAL_COOKIE_NAME = "reachus_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

// Ephemeral fallback secret for local dev when SESSION_SECRET isn't provided
const globalForSecret = globalThis as unknown as { __reachusSessionSecret?: string };
function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (!globalForSecret.__reachusSessionSecret) {
    globalForSecret.__reachusSessionSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForSecret.__reachusSessionSecret;
}

function signPayload(payloadBase64: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadBase64)
    .digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isLocalAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);
}

export function createLocalSessionToken(email: string): string {
  const payload = {
    sub: "local-admin",
    email,
    role: "admin",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifyLocalSessionToken(token: string | undefined): AdminUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = signPayload(encoded);
  if (!safeEqual(sig, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (
      typeof payload.exp !== "number" ||
      payload.exp < Math.floor(Date.now() / 1000) ||
      payload.role !== "admin"
    ) {
      return null;
    }
    return {
      id: String(payload.sub || "local-admin"),
      email: String(payload.email || ""),
      role: "admin",
      authMode: "local",
    };
  } catch {
    return null;
  }
}

export function verifyLocalCredentials(email: string, password: string): boolean {
  const expectedEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const expectedPassword = process.env.ADMIN_PASSWORD || "";
  if (!expectedEmail || !expectedPassword) return false;
  return (
    safeEqual(email.trim().toLowerCase(), expectedEmail) &&
    safeEqual(password, expectedPassword)
  );
}

function isHttpsRequest(req?: Request): boolean {
  if (!req) return process.env.NODE_ENV === "production";
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export function attachLocalSessionCookie(
  res: NextResponse,
  email: string,
  req?: Request
): void {
  const token = createLocalSessionToken(email);
  res.cookies.set(LOCAL_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(req),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearLocalSessionCookie(res: NextResponse, req?: Request): void {
  res.cookies.set(LOCAL_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(req),
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();
      if (error || !user) return null;
      // Security rule: use app_metadata (never user_metadata) for authorization decisions
      const role = user.app_metadata?.role;
      if (role !== "admin") return null;
      return {
        id: user.id,
        email: user.email || "",
        role: "admin",
        authMode: "supabase",
      };
    } catch {
      return null;
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_COOKIE_NAME)?.value;
  return verifyLocalSessionToken(token);
}

export async function requireAdminApi(): Promise<
  { admin: AdminUser; errorResponse: null } | { admin: null; errorResponse: NextResponse }
> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return {
      admin: null,
      errorResponse: NextResponse.json(
        { error: "Unauthorized. Please sign in as an administrator." },
        { status: 401 }
      ),
    };
  }
  return { admin, errorResponse: null };
}
