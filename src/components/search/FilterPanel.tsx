import { CATEGORIES, CONDITIONS } from "@/lib/categories";
import type { ProductFilters } from "@/lib/types";

interface Props {
  filters: ProductFilters;
  cities: string[];
  /** When set, category is fixed by the route (e.g. /category/mobiles). */
  lockedCategory?: string;
  action: string;
  idPrefix: string;
}

/**
 * Filter form using a plain GET submission so it works without JavaScript and
 * produces shareable URLs. All values are re-validated server-side.
 */
export function FilterPanel({ filters, cities, lockedCategory, action, idPrefix }: Props) {
  return (
    <form action={action} method="get" className="space-y-6">
      {filters.q && <input type="hidden" name="q" value={filters.q} />}
      {filters.sort && filters.sort !== "newest" && (
        <input type="hidden" name="sort" value={filters.sort} />
      )}

      {!lockedCategory && (
        <fieldset>
          <legend className="text-sm font-semibold text-slate-900">Category</legend>
          <div className="mt-3 space-y-2">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="category"
                value=""
                defaultChecked={!filters.category}
                className="h-4 w-4 accent-emerald-600"
              />
              All categories
            </label>
            {CATEGORIES.map((c) => (
              <label key={c.slug} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="radio"
                  name="category"
                  value={c.slug}
                  defaultChecked={filters.category === c.slug}
                  className="h-4 w-4 accent-emerald-600"
                />
                {c.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Price (₹)</legend>
        <div className="mt-3 flex items-center gap-2">
          <label className="sr-only" htmlFor={`${idPrefix}-min`}>
            Minimum price
          </label>
          <input
            id={`${idPrefix}-min`}
            name="min"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Min"
            defaultValue={filters.minPrice ?? ""}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
          <span className="text-slate-400">–</span>
          <label className="sr-only" htmlFor={`${idPrefix}-max`}>
            Maximum price
          </label>
          <input
            id={`${idPrefix}-max`}
            name="max"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Max"
            defaultValue={filters.maxPrice ?? ""}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Condition</legend>
        <div className="mt-3 space-y-2">
          {CONDITIONS.map((c) => (
            <label key={c.value} className="flex items-start gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                name="condition"
                value={c.value}
                defaultChecked={filters.conditions?.includes(c.value)}
                className="mt-0.5 h-4 w-4 accent-emerald-600"
              />
              <span>
                {c.label}
                <span className="block text-xs text-slate-400">{c.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={`${idPrefix}-city`} className="text-sm font-semibold text-slate-900">
          Location
        </label>
        <select
          id={`${idPrefix}-city`}
          name="city"
          defaultValue={filters.city ?? ""}
          className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
        >
          <option value="">All of India</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          className="flex-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Apply filters
        </button>
        <a
          href={action}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Reset
        </a>
      </div>
    </form>
  );
}
