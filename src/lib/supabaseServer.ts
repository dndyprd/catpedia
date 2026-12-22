import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function readEnv(key: string): string | undefined {
  const metaEnv = import.meta.env as Record<string, string | undefined>;
  return metaEnv[key] || process.env[key];
}

export function getSupabaseServer(): SupabaseClient {
  const url = readEnv("SUPABASE_URL");
  const key = readEnv("SUPABASE_SERVICE_ROLE_KEY");

  if (!url || !key) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
