import "server-only";

import { cache } from "react";

import { isCategorySlug, isCondition } from "@/lib/categories";
import { DEMO_PRODUCTS } from "@/lib/demo-data";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type {
  Paginated,
  Product,
  ProductCondition,
  ProductFilters,
  SortOption,
} from "@/lib/types";

/**
 * Product data-access layer.
 *
 * Stage 1: reads from clearly-labelled demo data.
 * Stage 2: these functions will query Supabase (RLS-protected `listings` table)
 * with the same signatures, so pages and components do not need to change.
 */

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PRICE = 10_000_000; // ₹1 crore guard

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function toInt(v: string | undefined, min: number, max: number): number | undefined {
  if (!v) return undefined;
  const n = Number.parseInt(v, 10);
  if (!Number.isFinite(n)) return undefined;
  return Math.min(max, Math.max(min, n));
}

/** Parse untrusted URL search params into validated filters. */
export function parseFilters(params: RawParams): ProductFilters {
  const q = first(params.q)?.trim().slice(0, 100) || undefined;
  const cat = first(params.category);
  const condRaw = params.condition;
  const condList = (Array.isArray(condRaw) ? condRaw : condRaw ? condRaw.split(",") : [])
    .map((c) => c.trim())
    .filter(isCondition) as ProductCondition[];
  const sortRaw = first(params.sort);
  const sort: SortOption =
    sortRaw === "price_asc" || sortRaw === "price_desc" ? sortRaw : "newest";
  const city = first(params.city)?.trim().slice(0, 60) || undefined;

  return {
    q,
    category: isCategorySlug(cat) ? cat : undefined,
    minPrice: toInt(first(params.min), 0, MAX_PRICE),
    maxPrice: toInt(first(params.max), 0, MAX_PRICE),
    conditions: condList.length ? Array.from(new Set(condList)) : undefined,
    city,
    sort,
    page: toInt(first(params.page), 1, 10_000) ?? 1,
  };
}

function matches(p: Product, f: ProductFilters): boolean {
  if (p.status !== "active") return false;
  if (f.category && p.category !== f.category) return false;
  if (f.minPrice !== undefined && p.priceInr < f.minPrice) return false;
  if (f.maxPrice !== undefined && p.priceInr > f.maxPrice) return false;
  if (f.conditions?.length && !f.conditions.includes(p.condition)) return false;
  if (f.city && p.city.toLowerCase() !== f.city.toLowerCase()) return false;
  if (f.q) {
    const hay = `${p.title} ${p.brand} ${p.description} ${p.city}`.toLowerCase();
    const terms = f.q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.every((t) => hay.includes(t))) return false;
  }
  return true;
}

type DbListing = {
  id:string; seller_id:string; category_slug:string; title:string; brand:string; model:string;
  description:string; condition:string; price:number; original_price:number|null; images:string[];
  location:string; status:string; created_at:string; updated_at:string; stock:number;
};
const categoryMap: Record<string, Product["category"]> = {
  smartphones:"mobiles", mobiles:"mobiles", laptops:"laptops", tablets:"electronics",
  audio:"electronics", cameras:"electronics", computers:"electronics", accessories:"electronics",
  smartwatches:"electronics", electronics:"electronics", appliances:"appliances",
  fashion:"fashion", furniture:"furniture", other:"other",
};
const conditionMap: Record<string, Product["condition"]> = {
  "Like New":"like_new", "Excellent":"like_new", "Good":"good", "Fair":"fair",
  new:"like_new", like_new:"like_new", good:"good", fair:"fair", for_parts:"for_parts",
};
async function getLiveListings(): Promise<Product[]> {
  const db: any = await createClient();
  const { data, error } = await db.from("listings").select("*").eq("status","approved").order("created_at",{ascending:false}).limit(500);
  if (error) throw new Error(`Could not load marketplace listings: ${error.message}`);
  const rows = (data || []) as unknown as DbListing[];
  const sellerIds = [...new Set(rows.map(r => r.seller_id))];
  const { data: sellers } = sellerIds.length
    ? await db.from("profiles").select("id,full_name,store_name,seller_verified,created_at").in("id",sellerIds)
    : { data: [] as any[] };
  const sellerMap = new Map((sellers || []).map((x:any) => [x.id,x]));
  return rows.map(r => {
    const seller:any = sellerMap.get(r.seller_id);
    const location = (r.location || "India").split(",").map(x=>x.trim());
    return {
      id:r.id, title:r.title, description:r.description, category:categoryMap[r.category_slug] || "other",
      brand:r.brand || r.model || "Other", condition:conditionMap[r.condition] || "good",
      priceInr:Number(r.price), originalPriceInr:r.original_price ? Number(r.original_price) : undefined,
      city:location[0] || "India", state:location[1] || "", images:(r.images || []).filter(Boolean),
      seller:{id:r.seller_id,name:seller?.store_name || seller?.full_name || "Verified seller",type:"individual",
        verified:Boolean(seller?.seller_verified),memberSince:seller?.created_at || r.created_at,city:location[0] || "India"},
      status:r.status === "approved" ? "active" : r.status === "sold" ? "sold" : r.status === "pending_review" ? "draft" : "removed",
      featured:false, createdAt:r.created_at,updatedAt:r.updated_at,isDemo:false,
    } as Product;
  });
}
/**
 * Share one catalogue read across all Server Components in the same request.
 * The home page and listing pages previously triggered duplicate Supabase reads
 * when multiple sections requested products at the same time.
 */
const catalogue = cache(async (): Promise<Product[]> => {
  if (!isSupabaseConfigured) return DEMO_PRODUCTS;

  try {
    return await getLiveListings();
  } catch (error) {
    // A temporary Supabase outage or a stopped local Docker stack must not
    // take down the public storefront. Keep development usable while logging
    // the real cause so the database connection can be corrected.
    const message = error instanceof Error ? error.message : String(error);
    // Do not use console.error in a Server Component during development:
    // Next.js treats it as a development error and opens the red error overlay.
    // Keep the diagnostic visible in the terminal without interrupting the UI.
    console.warn(
      `[ReBuyz] Supabase catalogue request failed: ${message}. ` +
      `Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local, ` +
      `then confirm the selected Supabase project/local stack is online. ` +
      `Showing demo catalogue data for this request.`,
    );

    if (process.env.NODE_ENV !== "production") return DEMO_PRODUCTS;
    throw new Error(`Marketplace database is temporarily unavailable. ${message}`);
  }
});

export async function getProducts(filters: ProductFilters): Promise<Paginated<Product>> {
  const pageSize = filters.pageSize ?? DEFAULT_PAGE_SIZE;
  const list = (await catalogue()).filter((p) => matches(p, filters));

  switch (filters.sort) {
    case "price_asc":
      list.sort((a, b) => a.priceInr - b.priceInr);
      break;
    case "price_desc":
      list.sort((a, b) => b.priceInr - a.priceInr);
      break;
    default:
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(filters.page ?? 1, totalPages);
  const start = (page - 1) * pageSize;
  return { items: list.slice(start, start + pageSize), total, page, pageSize, totalPages };
}

export async function getProductById(id: string): Promise<Product | null> {
  return (await catalogue()).find((p) => p.id === id && p.status !== "removed") ?? null;
}

export async function getFeaturedProducts(limit = 8): Promise<Product[]> {
  const products = await catalogue();
  return products.filter((p) => p.status === "active").slice(0, limit);
}

export async function getRecentProducts(limit = 8): Promise<Product[]> {
  return [...(await catalogue())]
    .filter((p) => p.status === "active")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  return (await catalogue()).filter(
    (p) => p.id !== product.id && p.category === product.category && p.status === "active",
  ).slice(0, limit);
}

export async function getCategoryCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const p of await catalogue()) {
    if (p.status === "active") counts[p.category] = (counts[p.category] ?? 0) + 1;
  }
  return counts;
}

export async function getCities(): Promise<string[]> {
  return Array.from(new Set((await catalogue()).map((p) => p.city))).sort();
}

export const isUsingDemoData = !isSupabaseConfigured;
