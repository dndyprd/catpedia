import type { APIRoute } from "astro";

export const prerender = false;

interface RoboflowPrediction {
  class?: string;
  confidence?: number;
  width?: number;
  height?: number;
}

interface RoboflowResponse {
  predictions?: RoboflowPrediction[];
  image?: { width?: number; height?: number };
  message?: string;
}

const CAT_GATE_MIN_CONFIDENCE = 0.65;
const MIN_BOX_AREA_RATIO = 0.015;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

async function inferRoboflow(
  model: string,
  apiKey: string,
  base64Image: string,
  confidenceParam = 15
) {
  const rfRes = await fetch(
    `https://serverless.roboflow.com/${model}?confidence=${confidenceParam}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: base64Image,
    }
  );

  const result = (await rfRes.json().catch(() => ({}))) as RoboflowResponse;
  return { ok: rfRes.ok, status: rfRes.status, result };
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const apiKey = import.meta.env.ROBOFLOW_API_KEY;
    const breedModel = import.meta.env.ROBOFLOW_MODEL_CAT_BREED;
    const gateModel = import.meta.env.ROBOFLOW_MODEL_CAT_GATE;

    if (!apiKey || !breedModel) {
      return Response.json(
        { error: "Roboflow configuration is missing." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("image");

    if (!(file instanceof File) || file.size === 0) {
      return Response.json({ error: "Please upload an image file." }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const base64Image = toBase64(bytes);

    // Cat Gate, check cat in the photo
    let gateConfidence = 0;
    if (gateModel) {
      const gateRes = await inferRoboflow(gateModel, apiKey, base64Image, 15);

      if (!gateRes.ok) {
        return Response.json(
          { error: gateRes.result?.message || "Failed to run cat gate check." },
          { status: gateRes.status }
        );
      }

      const gatePreds = Array.isArray(gateRes.result?.predictions)
        ? gateRes.result.predictions
        : [];
      const imgW = gateRes.result?.image?.width || 1;
      const imgH = gateRes.result?.image?.height || 1;
      const totalArea = imgW * imgH;

      const validCats = gatePreds.filter((pred) => {
        const label = (pred.class || "").toLowerCase();
        const conf = pred.confidence ?? 0;
        const areaRatio =
          totalArea > 0 ? ((pred.width ?? 0) * (pred.height ?? 0)) / totalArea : 0;
        return (label === "cat" || label.includes("cat")) &&
          conf >= CAT_GATE_MIN_CONFIDENCE &&
          areaRatio >= MIN_BOX_AREA_RATIO;
      });

      if (validCats.length === 0) {
        return Response.json(
          {
            isCat: false,
            error: "No cat detected in this photo. Please upload a clear cat photo.",
          },
          { status: 422 }
        );
      }

      gateConfidence = Math.max(...validCats.map((p) => p.confidence ?? 0));
    }

    // Breed Detection
    const breedRes = await inferRoboflow(breedModel, apiKey, base64Image, 15);

    if (!breedRes.ok) {
      return Response.json(
        { error: breedRes.result?.message || "Failed to process image." },
        { status: breedRes.status }
      );
    }

    const predictions = Array.isArray(breedRes.result?.predictions)
      ? breedRes.result.predictions
      : [];

    if (predictions.length === 0) {
      return Response.json(
        { error: "No cat breed detected. Try a clearer photo or another breed." },
        { status: 404 }
      );
    }

    const best = predictions.sort(
      (a, b) => (b.confidence ?? 0) - (a.confidence ?? 0)
    )[0];

    return Response.json({
      isCat: true,
      breed: best.class,
      confidence: best.confidence ?? 0,
      gateConfidence,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error.";
    return Response.json({ error: message }, { status: 500 });
  }
};