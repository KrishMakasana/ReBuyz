/**
 * Shared domain types. These mirror the planned Supabase schema (Stage 2) so the
 * UI can switch from demo data to the real database without component changes.
 */

export type CategorySlug =
  | "mobiles"
  | "laptops"
  | "electronics"
  | "appliances"
  | "fashion"
  | "furniture"
  | "other";

export type ProductCondition = "new" | "like_new" | "good" | "fair" | "for_parts";

export type ListingStatus = "draft" | "active" | "reserved" | "sold" | "removed";

export type SellerType = "individual" | "business";

export interface Category {
  slug: CategorySlug;
  name: string;
  description: string;
  icon: string; // lucide icon key, resolved in CategoryIcon
  image: string;
}

export interface SellerSummary {
  id: string;
  name: string;
  type: SellerType;
  verified: boolean; // true only when an admin approved the seller application
  memberSince: string; // ISO date
  city: string;
  avatarUrl?: string;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  category: CategorySlug;
  brand: string;
  condition: ProductCondition;
  priceInr: number; // stored as whole rupees in demo; paise in DB (see schema)
  originalPriceInr?: number;
  city: string;
  state: string;
  images: string[];
  seller: SellerSummary;
  status: ListingStatus;
  featured: boolean;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  isDemo: boolean;
}

export type SortOption = "newest" | "price_asc" | "price_desc";

export interface ProductFilters {
  q?: string;
  category?: CategorySlug;
  minPrice?: number;
  maxPrice?: number;
  conditions?: ProductCondition[];
  city?: string;
  sort?: SortOption;
  page?: number;
  pageSize?: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
