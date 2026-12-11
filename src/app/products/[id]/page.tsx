import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  Building2,
  Calendar,
  ChevronRight,
  Flag,
  Heart,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductGrid } from "@/components/product/ProductGrid";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CATEGORY_MAP, CONDITIONS, CONDITION_LABEL } from "@/lib/categories";
import { discountPercent, formatDate, formatINR, timeAgo } from "@/lib/format";
import { getProductById, getRelatedProducts } from "@/lib/data/products";
import { getSession } from "@/lib/auth/session";
import { addToCartAction } from "@/app/cart/actions";
import { saveFavoriteAction } from "@/app/favorites/actions";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const p = await getProductById(id);
  if (!p) return { title: "Listing not found" };
  return {
    title: p.title,
    description: p.description.slice(0, 160),
    openGraph: { images: p.images.slice(0, 1) },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) notFound();

  const related = await getRelatedProducts(product);
  const session = await getSession();
  const category = CATEGORY_MAP[product.category];
  const off = discountPercent(product.priceInr, product.originalPriceInr);
  const conditionHint = CONDITIONS.find((c) => c.value === product.condition)?.hint;
  const available = product.status === "active";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <Link href="/" className="hover:text-slate-900">Home</Link>
          </li>
          <li aria-hidden><ChevronRight className="h-4 w-4" /></li>
          <li>
            <Link href={`/category/${category.slug}`} className="hover:text-slate-900">
              {category.name}
            </Link>
          </li>
          <li aria-hidden><ChevronRight className="h-4 w-4" /></li>
          <li aria-current="page" className="max-w-[16rem] truncate text-slate-700">
            {product.title}
          </li>
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0">
          <ProductGallery images={product.images} title={product.title} />

          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">Details</h2>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
              {[
                ["Brand", product.brand],
                ["Condition", CONDITION_LABEL[product.condition]],
                ["Category", category.name],
                ["Location", `${product.city}, ${product.state}`],
                ["Listed", formatDate(product.createdAt)],
                ["Updated", formatDate(product.updatedAt)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
            <h2 className="mt-8 text-lg font-semibold text-slate-900">Description</h2>
            <p className="mt-3 whitespace-pre-line leading-7 text-slate-700">{product.description}</p>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-36 lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-3xl font-extrabold tracking-tight text-slate-900">
                  {formatINR(product.priceInr)}
                </p>
                {off && (
                  <p className="mt-1 text-sm">
                    <span className="text-slate-400 line-through">
                      {formatINR(product.originalPriceInr!)}
                    </span>{" "}
                    <span className="font-semibold text-emerald-600">{off}% below original price</span>
                  </p>
                )}
              </div>
              {session?.profile.role === "customer" && !product.isDemo ? <form action={saveFavoriteAction}><input type="hidden" name="listing_id" value={product.id}/><button className="rounded-full border border-slate-200 p-2.5 text-slate-600 hover:text-rose-600" aria-label="Save to favorites" title="Save to favorites"><Heart className="h-5 w-5" aria-hidden/></button></form> : <Link href={`/login?next=${encodeURIComponent(`/products/${product.id}`)}`} className="rounded-full border border-slate-200 p-2.5 text-slate-600 hover:text-rose-600" aria-label="Log in to save to favorites" title="Log in to save"><Heart className="h-5 w-5" aria-hidden/></Link>}
            </div>
            <h1 className="mt-4 text-xl font-semibold text-slate-900">{product.title}</h1>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700" title={conditionHint}>
                {CONDITION_LABEL[product.condition]}
              </span>
              <span
                className={`rounded-full px-2.5 py-1 font-medium ${
                  available ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                }`}
              >
                {available ? "Available" : product.status === "sold" ? "Sold" : "Reserved"}
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" aria-hidden />
                {product.city}, {product.state}
              </span>
              <time dateTime={product.createdAt}>{timeAgo(product.createdAt)}</time>
            </div>

            <div className="mt-6 space-y-2">
              {product.isDemo ? <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Demo products cannot be purchased.</p>
              : session?.profile.role === "customer" ? <><form action={addToCartAction}><input type="hidden" name="listing_id" value={product.id}/><button type="submit" disabled={!available} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"><ShoppingBag className="h-4 w-4" aria-hidden />Add to cart</button></form><Link href="/cart" className="flex w-full items-center justify-center rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:border-emerald-400">View cart</Link></>
              : session?.profile.role === "seller" ? <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">Seller accounts cannot purchase marketplace products. Use your seller dashboard to manage your store.</p>
              : session?.profile.role === "admin" ? <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">Administrator accounts use the admin panel and cannot place customer orders.</p>
              : <Link href={`/login?next=${encodeURIComponent(`/products/${product.id}`)}`} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white">Sign in to add to cart</Link>}
              <p className="flex items-start gap-1.5 pt-1 text-xs text-slate-500"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />Cash on delivery is available now. Online payment will appear as selectable after the secure payment gateway is configured.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-slate-900">Seller</h2>
            <div className="mt-3 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                {product.seller.type === "business" ? (
                  <Building2 className="h-6 w-6" aria-hidden />
                ) : (
                  <UserRound className="h-6 w-6" aria-hidden />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{product.seller.name}</p>
                <p className="text-xs capitalize text-slate-500">{product.seller.type} seller</p>
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              {product.seller.verified && (
                <li className="flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4 text-emerald-600" aria-hidden />
                  Identity verified by admin
                </li>
              )}
              <li className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-400" aria-hidden />
                Member since {formatDate(product.seller.memberSince)}
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden />
                {product.seller.city}
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm">
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden />
              Stay safe
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600">
              <li>Inspect the item before paying in person.</li>
              <li>Never share OTPs or pay outside the platform.</li>
              <li>Report listings that look suspicious.</li>
            </ul>
            <Link
              href={`/login?next=/products/${product.id}`}
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden /> Report this listing (login required)
            </Link>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <SectionHeader
            title={`More in ${category.name}`}
            href={`/category/${category.slug}`}
          />
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
