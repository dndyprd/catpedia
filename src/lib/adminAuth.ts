import { createHmac, timingSafeEqual } from "node:crypto";
import type { AstroCookies } from "astro";
import { getSupabaseServer } from "./supabaseServer";

export const ADMIN_COOKIE_NAME = "catpedia_admin_session";

export interface AdminSessionPayload {
  userId: string;
  email: string;
  role: string;
  exp: number;
}

export interface AuthenticatedAdmin {
  userId: string;
  email: string;
  fullName: string | null;
  role: "admin";
}

function getSecret(): string {
  const metaEnv = import.meta.env as Record<string, string | undefined>;
  const secret = metaEnv.ADMIN_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET;
  if (!secret) {
    throw new Error("Missing ADMIN_SESSION_SECRET.");
  }
  return secret;
}

export function sanitizeRedirectPath(value: unknown, fallback = "/admin"): string {
  const candidate = String(value ?? "").trim();
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) {
    return fallback;
  }
  return candidate;
}

export function createAdminSessionToken(user: {
  id: string;
  email: string;
  role: string;
}): string {
  const payloadObj: AdminSessionPayload = {
    userId: user.id,
    email: user.email,
    role: user.role.trim().toLowerCase(),
    exp: Date.now() + 1000 * 60 * 60 * 24,
  };

  const payload = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAdminSession(
  cookieValue: string | undefined
): AdminSessionPayload | null {
  if (!cookieValue) return null;
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return null;

  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as AdminSessionPayload;

    if (
      typeof parsed?.userId !== "string" ||
      !parsed.userId ||
      String(parsed?.role ?? "").trim().toLowerCase() !== "admin" ||
      typeof parsed?.exp !== "number" ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function requireAdminSession(
  cookies: AstroCookies
): Promise<AuthenticatedAdmin | null> {
  const payload = verifyAdminSession(cookies.get(ADMIN_COOKIE_NAME)?.value);
  if (!payload) {
    return null;
  }

  const supabase = getSupabaseServer();
  const { data: user, error } = await supabase
    .from("users")
    .select("id, email, full_name, role")
    .eq("id", payload.userId)
    .maybeSingle();

    if (error) {
      console.error("Supabase users query error during session check:", error.message);
      return null;
    }

    if (!user || String(user.role ?? "").trim().toLowerCase() !== "admin") {
      cookies.delete(ADMIN_COOKIE_NAME, { path: "/" });
      return null;
    }

    return {
      userId: String(user.id),
      email: String(user.email ?? payload.email),
      fullName: user.full_name ? String(user.full_name) : null,
      role: "admin",
    };
  }
