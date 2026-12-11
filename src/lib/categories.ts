import type { Category, CategorySlug, ProductCondition } from "./types";

const u = (id: string, w = 800) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

export const CATEGORIES: Category[] = [
  {
    slug: "mobiles",
    name: "Mobiles",
    description: "Pre-owned smartphones, tablets and accessories",
    icon: "smartphone",
    image: u("photo-1511707171634-5f897ff02aa9", 600),
  },
  {
    slug: "laptops",
    name: "Laptops",
    description: "Laptops, MacBooks and notebooks for work and study",
    icon: "laptop",
    image: u("photo-1496181133206-80ce9b88a853", 600),
  },
  {
    slug: "electronics",
    name: "Electronics",
    description: "TVs, cameras, audio, gaming and more",
    icon: "headphones",
    image: u("photo-1505740420928-5e560c06d30e", 600),
  },
  {
    slug: "appliances",
    name: "Appliances",
    description: "Refrigerators, washing machines, ACs and kitchen appliances",
    icon: "refrigerator",
    image: u("photo-1571175443880-49e1d25b2bc5", 600),
  },
  {
    slug: "fashion",
    name: "Fashion",
    description: "Clothing, footwear, bags and accessories",
    icon: "shirt",
    image: u("photo-1542291026-7eec264c27ff", 600),
  },
  {
    slug: "furniture",
    name: "Furniture",
    description: "Sofas, beds, tables, chairs and home décor",
    icon: "sofa",
    image: u("photo-1555041469-a586c61ea9bc", 600),
  },
  {
    slug: "other",
    name: "Other Goods",
    description: "Bicycles, books, instruments, sports and hobbies",
    icon: "package",
    image: u("photo-1485965120184-e220f721d03e", 600),
  },
];

export const CATEGORY_MAP: Record<CategorySlug, Category> = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c]),
) as Record<CategorySlug, Category>;

export function isCategorySlug(value: string | undefined | null): value is CategorySlug {
  return !!value && value in CATEGORY_MAP;
}

export const CONDITIONS: { value: ProductCondition; label: string; hint: string }[] = [
  { value: "new", label: "New", hint: "Unused, sealed or with tags" },
  { value: "like_new", label: "Like new", hint: "Barely used, no visible wear" },
  { value: "good", label: "Good", hint: "Normal signs of use, fully working" },
  { value: "fair", label: "Fair", hint: "Visible wear, works as expected" },
  { value: "for_parts", label: "For parts", hint: "Not fully working" },
];

export const CONDITION_LABEL: Record<ProductCondition, string> = Object.fromEntries(
  CONDITIONS.map((c) => [c.value, c.label]),
) as Record<ProductCondition, string>;

export function isCondition(value: string): value is ProductCondition {
  return value in CONDITION_LABEL;
}

export { u as unsplash };
