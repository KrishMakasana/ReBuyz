import type { Metadata } from "next";
import { ListingBrowser } from "@/components/search/ListingBrowser";
import { parseFilters } from "@/lib/data/products";
import { CATEGORY_MAP } from "@/lib/categories";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  return { title: f.q ? `Search: ${f.q}` : "All listings" };
}

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const raw = await searchParams;
  const filters = parseFilters(raw);
  const cat = filters.category ? CATEGORY_MAP[filters.category].name : null;
  const title = filters.q
    ? `Results for “${filters.q}”${cat ? ` in ${cat}` : ""}`
    : cat
      ? cat
      : "All listings";

  return (
    <ListingBrowser
      title={title}
      description="Pre-owned items from verified sellers across India."
      filters={filters}
      rawParams={raw}
      basePath="/search"
    />
  );
}
