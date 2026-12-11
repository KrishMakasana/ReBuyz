import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListingBrowser } from "@/components/search/ListingBrowser";
import { parseFilters } from "@/lib/data/products";
import { CATEGORIES, CATEGORY_MAP, isCategorySlug } from "@/lib/categories";

type Params = Promise<{ slug: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  if (!isCategorySlug(slug)) return { title: "Category not found" };
  const c = CATEGORY_MAP[slug];
  return { title: `Used ${c.name}`, description: c.description };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SP;
}) {
  const { slug } = await params;
  if (!isCategorySlug(slug)) notFound();
  const raw = await searchParams;
  const filters = { ...parseFilters(raw), category: slug };
  const c = CATEGORY_MAP[slug];

  return (
    <ListingBrowser
      title={`Used ${c.name}`}
      description={c.description}
      filters={filters}
      rawParams={raw}
      basePath={`/category/${slug}`}
      lockedCategory={slug}
    />
  );
}
