import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Clock,
  CreditCard,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import { SearchBar } from "@/components/search/SearchBar";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductImage } from "@/components/product/ProductImage";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CategoryIcon } from "@/components/category/CategoryIcon";
import { CATEGORIES } from "@/lib/categories";
import { getCategoryCounts, getFeaturedProducts, getRecentProducts } from "@/lib/data/products";
import { getSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

const popularSearches = ["iPhone", "MacBook", "Sofa", "Washing machine", "Nike"];

export default async function HomePage() {
  const session = await getSession();
  if (session?.profile.role === "admin") redirect("/admin");
  const [featured, recent, counts] = await Promise.all([
    getFeaturedProducts(8),
    getRecentProducts(8),
    getCategoryCounts(),
  ]);
  const heroImages = featured.slice(0, 4);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50 via-white to-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-emerald-700 shadow-sm ring-1 ring-emerald-100">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
              Every seller is reviewed by our team
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Pre-owned, <span className="text-emerald-600">fairly priced</span>, quality checked.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
              Buy and sell phones, laptops, electronics, appliances, fashion and furniture across India
              — from sellers verified before they can list.
            </p>
            <div className="mt-8 max-w-xl">
              <Suspense fallback={<div className="h-14 rounded-xl bg-white shadow" />}>
                <SearchBar variant="hero" />
              </Suspense>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-slate-500">Popular:</span>
                {popularSearches.map((s) => (
                  <Link
                    key={s}
                    href={`/search?q=${encodeURIComponent(s)}`}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-700 hover:border-emerald-300 hover:text-emerald-700"
                  >
                    {s}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="relative hidden lg:block" aria-hidden>
            <div className="absolute -right-10 -top-10 h-72 w-72 rounded-full bg-emerald-200/40 blur-3xl" />
            <div className="absolute -bottom-10 left-0 h-60 w-60 rounded-full bg-sky-200/40 blur-3xl" />
            <div className="relative grid grid-cols-2 gap-4">
              {heroImages.map((p, i) => (
                <div
                  key={p.id}
                  className={`relative overflow-hidden rounded-3xl bg-slate-100 shadow-xl ring-1 ring-black/5 ${
                    i % 2 === 0 ? "aspect-[4/5]" : "mt-10 aspect-[4/5]"
                  }`}
                >
                  <ProductImage src={p.images[0]} alt="" sizes="300px" priority={i < 2} />
                  <div className="absolute inset-x-3 bottom-3 rounded-xl bg-white/90 px-3 py-2 backdrop-blur">
                    <p className="truncate text-xs font-medium text-slate-600">{p.title}</p>
                    <p className="text-sm font-bold text-slate-900">
                      ₹{p.priceInr.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <SectionHeader title="Browse by category" href="/search" linkLabel="All listings" />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {CATEGORIES.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/category/${c.slug}`}
                className="group flex h-full flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 text-center transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-600 group-hover:text-white">
                  <CategoryIcon name={c.icon} className="h-7 w-7" />
                </span>
                <span className="mt-3 text-sm font-semibold text-slate-900">{c.name}</span>
                <span className="mt-0.5 text-xs text-slate-500">
                  {counts[c.slug] ?? 0} listing{(counts[c.slug] ?? 0) === 1 ? "" : "s"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <SectionHeader
          title="Featured picks"
          subtitle="Hand-picked listings in great condition"
          href="/search"
        />
        <ProductGrid products={featured} />
      </section>

      {/* Trust strip */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 rounded-3xl bg-slate-900 p-6 text-white sm:grid-cols-2 sm:p-10 lg:grid-cols-4">
          {[
            {
              Icon: ShieldCheck,
              title: "Verified sellers",
              text: "Sellers submit ID and are approved by an admin before they can list.",
            },
            {
              Icon: Users,
              title: "Separate roles",
              text: "Buyer, seller and admin accounts each have strictly enforced permissions.",
            },
            {
              Icon: CreditCard,
              title: "Secure payments",
              text: "Razorpay checkout with server-side verification (coming in a later stage).",
            },
            {
              Icon: Clock,
              title: "Order history",
              text: "Track every order from pending to delivered in your account.",
            },
          ].map(({ Icon, title, text }) => (
            <div key={title} className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-6 text-slate-400">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <SectionHeader
          title="Recently listed"
          subtitle="Fresh listings from across India"
          href="/search?sort=newest"
        />
        <ProductGrid products={recent} />
      </section>

      {/* Category spotlights */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {CATEGORIES.filter((c) => ["mobiles", "laptops", "furniture"].includes(c.slug)).map((c) => (
            <Link
              key={c.slug}
              href={`/category/${c.slug}`}
              className="group relative isolate flex aspect-[16/10] items-end overflow-hidden rounded-3xl bg-slate-200"
            >
              <ProductImage
                src={c.image}
                alt=""
                sizes="(min-width: 768px) 33vw, 100vw"
                className="-z-10 transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
              <div className="p-6 text-white">
                <h3 className="text-xl font-bold">{c.name}</h3>
                <p className="mt-1 text-sm text-slate-200">{c.description}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-emerald-300">
                  Shop now <ArrowRight className="h-4 w-4" aria-hidden />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Sell CTA */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-sky-50 p-8 sm:p-12 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Have something to sell?
            </h2>
            <p className="mt-3 text-slate-600">
              Complete the seller registration form with your store, product categories and business address. Once an admin approves your application, you can post listings with photos, set your price and manage orders.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/seller/register"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                <Store className="h-4 w-4" aria-hidden />
                Apply to sell
              </Link>
              <Link
                href="/help/seller-verification"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                How verification works
              </Link>
            </div>
          </div>
          <ol className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {[
              { Icon: Users, step: "1", title: "Apply", text: "Share your store and business details." },
              { Icon: BadgeCheck, step: "2", title: "Get approved", text: "An admin reviews your application." },
              { Icon: Camera, step: "3", title: "List & sell", text: "Post photos, set a price, start selling." },
            ].map(({ Icon, step, title, text }) => (
              <li key={step} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <div className="flex items-center gap-2">
                  <Icon className="h-5 w-5 text-emerald-600" aria-hidden />
                  <span className="text-xs font-semibold text-slate-400">STEP {step}</span>
                </div>
                <h3 className="mt-2 font-semibold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm text-slate-500">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

    </>
  );
}
