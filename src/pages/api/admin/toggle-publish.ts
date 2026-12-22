import type { APIRoute } from "astro";
import { requireAdminSession } from "../../../lib/adminAuth";
import { getSupabaseServer } from "../../../lib/supabaseServer";

export const prerender = false;

const UUID_OR_INT_RE = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d+)$/i;

function parseBooleanFlag(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return null;
}

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const session = await requireAdminSession(cookies);
    if (!session) {
      return Response.json(
        { error: "Unauthorized. Admin login required." },
        { status: 401 }
      );
    }

    const contentType = request.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");

    let rawId: unknown;
    let rawPublish: unknown;

    if (isJson) {
      const body = await request.json().catch(() => ({}));
      rawId = body?.id;
      rawPublish = body?.is_publish;
    } else {
      const formData = await request.formData().catch(() => null);
      rawId = formData?.get("id");
      rawPublish = formData?.get("is_publish");
    }

    const catId = String(rawId ?? "").trim();
    const nextPublish = parseBooleanFlag(rawPublish);

    if (!UUID_OR_INT_RE.test(catId) || nextPublish === null) {
      return Response.json(
        { error: "Invalid cat id or is_publish value." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServer();
    const { data, error } = await supabase
      .from("catpedia_cats")
      .update({ is_publish: nextPublish })
      .eq("id", catId)
      .select("id, is_publish")
      .maybeSingle();

    if (error) {
      return Response.json(
        { error: `Failed to update publish status: ${error.message}` },
        { status: 500 }
      );
    }

    if (!data) {
      return Response.json(
        { error: "Cat record not found." },
        { status: 404 }
      );
    }

    if (!isJson) {
      return new Response(null, {
        status: 303,
        headers: { Location: "/admin" },
      });
    }

    return Response.json({
      ok: true,
      id: String(data.id),
      is_publish: Boolean(data.is_publish),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update publish status.";
    return Response.json({ error: message }, { status: 500 });
  }
};
