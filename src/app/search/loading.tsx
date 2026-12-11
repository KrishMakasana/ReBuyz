import { ProductGridSkeleton } from "@/components/product/ProductGrid";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" role="status" aria-label="Loading">
      <div className="mb-6 h-8 w-64 animate-pulse rounded bg-slate-100" />
      <ProductGridSkeleton />
    </div>
  );
}
