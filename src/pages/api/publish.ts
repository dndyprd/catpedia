import { Buffer } from "node:buffer";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { APIRoute } from "astro";
import { createClient } from "@supabase/supabase-js";

export const prerender = false;

const BUCKET_NAME = "catpedia";
const DEVICE_COOKIE = "catpedia_device";
const DAILY_LIMIT_TABLE = "cat_submission_daily_limits";
const DAILY_SUBMISSION_LIMIT = 5;
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const IMAGE_TYPES = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

type Reservation = {
  deviceHash: string;
  submissionDay: string;
  slot: number;
};

const signDeviceId = (deviceId: string, secret: string) =>
  createHmac("sha256", secret).update(deviceId).digest("hex");

const resolveDeviceCookie = (cookie: string | undefined, secret: string) => {
  const [deviceId, signature, extra] = cookie?.split(".") ?? [];
  if (deviceId && signature && !extra && /^[\da-f-]{36}$/i.test(deviceId)) {
    const expected = Buffer.from(signDeviceId(deviceId, secret), "hex");
    const received = Buffer.from(signature, "hex");
    if (received.length === expected.length && timingSafeEqual(received, expected)) {
      return { deviceId, value: `${deviceId}.${signature}` };
    }
  }

  const newDeviceId = randomUUID();
  return {
    deviceId: newDeviceId,
    value: `${newDeviceId}.${signDeviceId(newDeviceId, secret)}`,
  };
};

export const POST: APIRoute = async ({ request, cookies }) => {
  let supabase: ReturnType<typeof createClient> | undefined;
  let reservation: Reservation | null = null;
  let uploadedFilePath: string | null = null;

  const rollback = async () => {
    if (!supabase) return;

    if (uploadedFilePath) {
      try {
        const { error } = await supabase.storage
          .from(BUCKET_NAME)
          .remove([uploadedFilePath]);
        if (error) {
          console.error("Failed to remove uploaded cat image during rollback:", error.message);
        } else {
          uploadedFilePath = null;
        }
      } catch (error) {
        console.error("Failed to remove uploaded cat image during rollback:", error);
      }
    }

    if (reservation) {
      try {
        const { error } = await supabase
          .from(DAILY_LIMIT_TABLE)
          .delete()
          .eq("device_hash", reservation.deviceHash)
          .eq("submission_day", reservation.submissionDay)
          .eq("slot", reservation.slot);
        if (error) {
          console.error("Failed to release cat submission reservation:", error.message);
        } else {
          reservation = null;
        }
      } catch (error) {
        console.error("Failed to release cat submission reservation:", error);
      }
    }
  };

  try {
    const supabaseUrl = import.meta.env.SUPABASE_URL;
    const serviceRoleKey = import.meta.env.SUPABASE_SERVICE_ROLE_KEY;
    const deviceIdSecret = import.meta.env.DEVICE_ID_SECRET;

    if (!supabaseUrl || !serviceRoleKey || !deviceIdSecret) {
      return Response.json(
        { error: "Supabase or device rate-limit configuration is missing." },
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
      return Response.json({ error: "Image file is required." }, { status: 400 });
    }

    if (file.size > 3 * 1024 * 1024) {
      return Response.json({ error: "Image size must be 3MB or less." }, { status: 413 });
    }

    const extension = IMAGE_TYPES.get(file.type);
    if (!extension) {
      return Response.json(
        { error: "Only JPG, PNG, and WEBP images are allowed." },
        { status: 415 }
      );
    }

    supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const resolvedDevice = resolveDeviceCookie(
      cookies.get(DEVICE_COOKIE)?.value,
      deviceIdSecret
    );
    cookies.set(DEVICE_COOKIE, resolvedDevice.value, {
      path: "/",
      httpOnly: true,
      secure: import.meta.env.PROD,
      sameSite: "lax",
      maxAge: COOKIE_MAX_AGE,
    });

    const deviceHash = createHmac("sha256", deviceIdSecret)
      .update(`catpedia-device:${resolvedDevice.deviceId}`)
      .digest("hex");
    const submissionDay = new Date().toISOString().slice(0, 10);

    const { error: staleReservationsError } = await supabase
      .from(DAILY_LIMIT_TABLE)
      .delete()
      .lt("submission_day", submissionDay);
    if (staleReservationsError) {
      console.error("Failed to clear old cat submission reservations:", staleReservationsError.message);
      return Response.json(
        { error: "Unable to check the daily submission limit." },
        { status: 500 }
      );
    }

    for (let slot = 1; slot <= DAILY_SUBMISSION_LIMIT; slot += 1) {
      const { error } = await supabase.from(DAILY_LIMIT_TABLE).insert({
        device_hash: deviceHash,
        submission_day: submissionDay,
        slot,
      });

      if (!error) {
        reservation = { deviceHash, submissionDay, slot };
        break;
      }
      if (error.code !== "23505") {
        console.error("Failed to reserve cat submission slot:", error.message);
        return Response.json(
          { error: "Unable to check the daily submission limit." },
          { status: 500 }
        );
      }
    }

    if (!reservation) {
      return Response.json(
        { error: "Daily limit reached: you can submit up to 5 cats per day from this browser." },
        { status: 429 }
      );
    }

    const slugifySegment = (value: string, fallback: string) => {
      const cleaned = value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      return cleaned || fallback;
    };

    const catSlug = slugifySegment(name, "cat");
    const breedSlug = slugifySegment(breed, "unknown");
    const filePath = `${catSlug}-${breedSlug}_${randomUUID()}.${extension}`;
    uploadedFilePath = filePath;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, await file.arrayBuffer(), {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      await rollback();
      return Response.json(
        { error: `Failed to upload image: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    const { data: inserted, error: insertError } = await supabase
      .from("catpedia_cats")
      .insert({
        name,
        breed,
        confidence,
        image_url: publicUrlData.publicUrl,
        is_publish: false,
      })
      .select()
      .single();

    if (insertError) {
      await rollback();
      return Response.json(
        { error: `Failed to save cat data: ${insertError.message}` },
        { status: 500 }
      );
    }

    uploadedFilePath = null;
    reservation = null;

    return Response.json(
      {
        message: "Submitted! Waiting for admin approval before appearing in the gallery.",
        cat: inserted,
      },
      { status: 201 }
    );
  } catch (err) {
    await rollback();
    const message = err instanceof Error ? err.message : "Unexpected server error.";
    return Response.json({ error: message }, { status: 500 });
  }
};
