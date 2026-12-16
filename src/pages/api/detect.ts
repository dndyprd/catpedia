import type { APIRoute } from "astro";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    // Validate environment variables
    const apiKey = import.meta.env.ROBOFLOW_API_KEY;
    const model = import.meta.env.ROBOFLOW_MODEL_ID;

    if (!apiKey || !model) {
      return Response.json(
        { error: "Roboflow configuration is missing in .env." },
        { status: 500 }
      );
    }

    // Read uploaded image from form data
    const formData = await request.formData();
    const file = formData.get("image");

    if (!(file instanceof File) || file.size === 0) {
      return Response.json({ error: "Please upload an image file." }, { status: 400 });
    }

    // Convert uploaded image to base64
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    const base64Image = btoa(binary);

    // Send image to Roboflow Serverless Hosted Model API
    const rfRes = await fetch(
      `https://serverless.roboflow.com/${model}?confidence=15`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: base64Image,
      }
    );

    const result = await rfRes.json();

    if (!rfRes.ok) {
      return Response.json(
        { error: result?.message || "Failed to process image with Roboflow." },
        { status: rfRes.status }
      );
    }

    const predictions = Array.isArray(result?.predictions) ? result.predictions : [];

    if (predictions.length === 0) {
      return Response.json(
        { error: "No cat breed detected. Try a clearer photo or another breed." },
        { status: 404 }
      );
    }

    // Get the Breed of Cat with the highest confidence
    const best = predictions.sort(
      (a: { confidence?: number }, b: { confidence?: number }) =>
        (b.confidence ?? 0) - (a.confidence ?? 0)
    )[0];

    return Response.json({
      breed: best.class,
      confidence: best.confidence ?? 0,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error.";
    return Response.json({ error: message }, { status: 500 });
  }
};