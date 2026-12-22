import type { APIRoute } from "astro";
import { ADMIN_COOKIE_NAME } from "../../../lib/adminAuth";

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  cookies.delete(ADMIN_COOKIE_NAME, { path: "/" });

  const accept = request.headers.get("accept") ?? "";
  const contentType = request.headers.get("content-type") ?? "";
  if (accept.includes("text/html") && !contentType.includes("application/json")) {
    return new Response(null, {
      status: 303,
      headers: { Location: "/auth" },
    });
  }

  return Response.json({ ok: true, redirectTo: "/auth" });
};
