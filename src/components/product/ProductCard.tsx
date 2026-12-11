import Link from "next/link";
import { BadgeCheck, Heart, MapPin } from "lucide-react";
import { CONDITION_LABEL, CATEGORY_MAP } from "@/lib/categories";
import { discountPercent, formatINR, timeAgo } from "@/lib/format";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { getSession } from "@/lib/auth/session";
import { saveFavoriteAction } from "@/app/favorites/actions";

export async function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const session = await getSession();
  const off = discountPercent(product.priceInr, product.originalPriceInr);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-200/60">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <ProductImage
          src={product.images[0]}
          alt={product.title}
          sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw"
          priority={priority}
          className="transition duration-300 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-1">
          {product.featured && (
            <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              Featured
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex items-baseline gap-2">
          <p className="text-lg font-bold text-slate-900">{formatINR(product.priceInr)}</p>
          {off && (
            <>
              <p className="text-xs text-slate-400 line-through">
                {formatINR(product.originalPriceInr!)}
              </p>
              <p className="text-xs font-semibold text-emerald-600">{off}% off</p>
            </>
          )}
        </div>
        <h3 className="mt-1 line-clamp-2 text-sm font-medium text-slate-700">
          <Link href={`/products/${product.id}`} className="after:absolute after:inset-0 focus:outline-none">
            {product.title}
          </Link>
        </h3>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
            {CONDITION_LABEL[product.condition]}
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
            {CATEGORY_MAP[product.category].name}
          </span>
          {product.seller.verified && (
            <span className="flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
              <BadgeCheck className="h-3 w-3" aria-hidden /> Verified seller
            </span>
          )}
        </div>
        <div className="mt-auto flex items-center justify-between pt-3 text-xs text-slate-500">
          <span className="flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {product.city}
          </span>
          <time dateTime={product.createdAt}>{timeAgo(product.createdAt)}</time>
        </div>
      </div>

      {session?.profile.role === "customer" && !product.isDemo ? (
        <form action={saveFavoriteAction} className="absolute right-2 top-2 z-10">
          <input type="hidden" name="listing_id" value={product.id}/>
          <button type="submit" className="rounded-full bg-white/90 p-2 text-slate-600 shadow-sm transition hover:text-rose-600" aria-label={`Save ${product.title} to favorites`} title="Save to favorites">
            <Heart className="h-4 w-4" aria-hidden />
          </button>
        </form>
      ) : session?.profile.role === "seller" || session?.profile.role === "admin" ? null : (
        <Link href={`/login?next=${encodeURIComponent(`/products/${product.id}`)}`} className="absolute right-2 top-2 z-10 rounded-full bg-white/90 p-2 text-slate-600 shadow-sm transition hover:text-rose-600" aria-label={`Sign in to save ${product.title} to favorites`} title="Sign in to save">
          <Heart className="h-4 w-4" aria-hidden />
        </Link>
      )}
    </article>
  );
}
