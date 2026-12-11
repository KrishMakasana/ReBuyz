/**
 * Public Supabase configuration. These values are safe to expose to the
 * browser — access control is enforced by Row Level Security in the database.
 * The service-role key is intentionally NOT referenced here.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const LISTING_IMAGES_BUCKET = "listing-images";
