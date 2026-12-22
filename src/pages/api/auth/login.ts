import type { APIRoute } from "astro";
import bcrypt from "bcryptjs";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  sanitizeRedirectPath,
} from "../../../lib/adminAuth";
import { getSupabaseServer } from "../../../lib/supabaseServer";

export const prerender = false;

async function parseLoginBody(request: Request): Promise<{
  email: string;
  password: string;
  redirectTo: string;
  isJson: boolean;
}> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const body = await request.json().catch(() => ({}));
    return {
      email: String(body?.email ?? "").trim().toLowerCase(),
      password: String(body?.password ?? ""),
      redirectTo: sanitizeRedirectPath(body?.redirectTo ?? body?.redirect_to, "/admin"),
      isJson: true,
    };
  }

  const formData = await request.formData().catch(() => null);
  return {
    email: String(formData?.get("email") ?? "").trim().toLowerCase(),
    password: String(formData?.get("password") ?? ""),
    redirectTo: sanitizeRedirectPath(formData?.get("redirect_to"), "/admin"),
    isJson: false,
  };
}

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const { email, password, redirectTo, isJson } = await parseLoginBody(request);

    if (!email || !password) {
      return Response.json(
        { error: "Email dan password wajib diisi." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServer();
    const escapedEmail = email.replace(/[%_\\]/g, "\\$&");
    const { data: user, error } = await supabase
      .from("users")
      .select("id, email, password_hash, full_name, role")
      .ilike("email", escapedEmail)
      .maybeSingle();

      if (error) {
        console.error("Supabase users query error during login:", error.message);
        return Response.json(
          { error: `Gagal mengakses data user: ${error.message}` },
          { status: 500 }
        );
      }

      if (!user || !user.password_hash) {
        return Response.json(
          { error: "Email atau password salah." },
          { status: 401 }
        );
      }

      const isValid = await bcrypt.compare(password, String(user.password_hash));
      if (!isValid) {
        return Response.json(
          { error: "Email atau password salah." },
          { status: 401 }
        );
      }

      const normalizedRole = String(user.role ?? "").trim().toLowerCase();
      if (normalizedRole !== "admin") {
        return Response.json(
          { error: "Akun ini tidak memiliki akses admin." },
          { status: 403 }
        );
      }

      const token = createAdminSessionToken({
        id: String(user.id),
        email: String(user.email),
        role: normalizedRole,
      });

      cookies.set(ADMIN_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: import.meta.env.PROD,
        maxAge: 60 * 60 * 24,
      });

      if (!isJson) {
        return new Response(null, {
          status: 303,
          headers: { Location: redirectTo },
        });
      }

      return Response.json({
        ok: true,
        redirectTo,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          role: normalizedRole,
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login gagal.";
      return Response.json({ error: message }, { status: 500 });
    }
  };
