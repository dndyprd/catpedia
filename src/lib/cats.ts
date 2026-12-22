import { getSupabaseServer } from "./supabaseServer";

export interface CatItem {
  id: string;
  name: string;
  confidence: number;
  breed: string;
  image: string;
  is_publish: boolean;
}

function mapCatRow(row: {
  id: unknown;
  name: unknown;
  confidence: unknown;
  breed: unknown;
  image_url: unknown;
  is_publish: unknown;
}): CatItem {
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? ""),
    confidence: Number(row.confidence ?? 0),
    breed: String(row.breed ?? ""),
    image: String(row.image_url ?? ""),
    is_publish: Boolean(row.is_publish),
  };
}

// Get all data (Admin page)
export async function getAllCats(): Promise<CatItem[]> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("catpedia_cats")
    .select("id, name, confidence, breed, image_url, is_publish")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch cats: ${error.message}`);
  }

  return (data ?? []).map(mapCatRow);
}

// Get published data (Gallery / Home)
export async function getPublishedCats(): Promise<CatItem[]> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("catpedia_cats")
    .select("id, name, confidence, breed, image_url, is_publish")
    .eq("is_publish", true)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch published cats: ${error.message}`);
  }

  return (data ?? []).map(mapCatRow);
}

export function extractBreeds(cats: CatItem[]): string[] {
  return Array.from(
    new Set(
      cats
        .map((cat) => cat.breed.trim().toLowerCase())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));
}

// Get Unique Breed From Input
export async function getBreeds(): Promise<string[]> {
  const cats = await getPublishedCats();
  return extractBreeds(cats);
}
