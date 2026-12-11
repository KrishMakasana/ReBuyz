import { Suspense } from "react";
import { SlidersHorizontal } from "lucide-react";
import { ProductGrid } from "@/components/product/ProductGrid";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterPanel } from "./FilterPanel";
import { Pagination } from "./Pagination";
import { SortSelect } from "./SortSelect";
import { getCities, getProducts } from "@/lib/data/products";
import { CONDITION_LABEL } from "@/lib/categories";
import type { ProductFilters } from "@/lib/types";

interface Props {
  title: string;
  description?: string;
  filters: ProductFilters;
  rawParams: Record<string, string | string[] | undefined>;
  basePath: string;
  lockedCategory?: string;
}

/** Shared listing browser used by /search and /category/[slug]. */
export async function ListingBrowser({
  title,
  description,
  filters,
  rawParams,
  basePath,
  lockedCategory,
}: Props) {
  const [result, cities] = await Promise.all([getProducts(filters), getCities()]);

  const activeChips = [
    filters.q && `“${filters.q}”`,
    filters.minPrice !== undefined && `Min ₹${filters.minPrice.toLocaleString("en-IN")}`,
    filters.maxPrice !== undefined && `Max ₹${filters.maxPrice.toLocaleString("en-IN")}`,
    ...(filters.conditions ?? []).map((c) => CONDITION_LABEL[c]),
    filters.city,
  ].filter(Boolean) as string[];

  const panel = (idPrefix: string) => (
    <FilterPanel
      filters={filters}
      cities={cities}
      lockedCategory={lockedCategory}
      action={basePath}
      idPrefix={idPrefix}
    />
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-slate-500">{description}</p>}
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-36 rounded-2xl border border-slate-200 bg-white p-5">{panel("desktop")}</div>
        </aside>

        <div>
          <details className="mb-4 rounded-2xl border border-slate-200 bg-white lg:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-slate-800">
              <SlidersHorizontal className="h-4 w-4" aria-hidden />
              Filters
              {activeChips.length > 0 && (
                <span className="rounded-full bg-emerald-600 px-2 text-xs text-white">
                  {activeChips.length}
                </span>
              )}
            </summary>
            <div className="border-t border-slate-200 p-4">{panel("mobile")}</div>
          </details>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-slate-600" aria-live="polite">
                <strong className="text-slate-900">{result.total}</strong>{" "}
                {result.total === 1 ? "listing" : "listings"}
              </p>
              {activeChips.map((c) => (
                <span key={c} className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  {c}
                </span>
              ))}
            </div>
            <Suspense>
              <SortSelect value={filters.sort ?? "newest"} />
            </Suspense>
          </div>

          {result.items.length === 0 ? (
            <EmptyState
              title="No listings match your filters"
              description="Try removing some filters, widening your price range or searching for a different term."
              action={{ href: basePath, label: "Clear filters" }}
            />
          ) : (
            <>
              <ProductGrid products={result.items} priorityCount={4} />
              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                basePath={basePath}
                params={rawParams}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
