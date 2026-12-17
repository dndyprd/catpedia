import type { APIRoute } from "astro";
import { createClient } from "@supabase/supabase-js";

export const prerender = false;
const BUCKET_NAME = "catpedia";

export const POST: APIRoute = async ({ request }) => {
  try {
    const supabaseUrl = import.meta.env.SUPABASE_URL;
    const serviceRoleKey = import.meta.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return Response.json(
        { error: "Supabase server configuration is missing." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("image");
    const name = String(formData.get("name") || "").trim();
    const breed = String(formData.get("breed") || "").trim();
    const parsedConfidence = Number(formData.get("confidence"));
    const confidence = Number.isFinite(parsedConfidence)
      ? Math.min(100, Math.max(0, Math.round(parsedConfidence * 100) / 100))
      : 0;

    if (!name || !breed) {
      return Response.json(
        { error: "Cat name and breed are required." },
        { status: 400 }
      );
    }

    if (!(file instanceof File) || file.size === 0) {
      return Response.json(
        { error: "Image file is required." },
        { status: 400 }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    // Created unique filename
    const slugifySegment = (value: string, fallback: string) => {
    const cleaned = value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    return cleaned || fallback;
    };

    const extFromName = file.name.split(".").pop()?.toLowerCase();
    const extFromMime = file.type.split("/").pop()?.toLowerCase();
    const ext = extFromName || extFromMime || "jpg";

    const catSlug = slugifySegment(name, "cat");
    const breedSlug = slugifySegment(breed, "unknown");
    const uid = crypto.randomUUID();

    const filePath = `${catSlug}-${breedSlug}_${uid}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, arrayBuffer, {
        contentType: file.type || "image/jpeg",
        upsert: false,
      });

    if (uploadError) {
      return Response.json(
        { error: `Failed to upload image: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    const imageUrl = publicUrlData.publicUrl;

    // Save into table catpedia_cats
    const { data: inserted, error: insertError } = await supabase
      .from("catpedia_cats")
      .insert({
        name,
        breed,
        confidence,
        image_url: imageUrl,
        is_publish: false,
      })
      .select()
      .single();

    if (insertError) {
      // Rollback file when insert DB failed
      await supabase.storage.from(BUCKET_NAME).remove([filePath]);
      return Response.json(
        { error: `Failed to save cat data: ${insertError.message}` },
        { status: 500 }
      );
    }

    return Response.json(
      {
        message: "Submitted! Waiting for admin approval before appearing in the gallery.",
        cat: inserted,
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error.";
    return Response.json({ error: message }, { status: 500 });
  }
};