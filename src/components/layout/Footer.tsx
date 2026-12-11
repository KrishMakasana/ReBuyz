import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import { Logo } from "./Logo";
import {getSession} from "@/lib/auth/session";

const columns = [
  {
    title: "Marketplace",
    links: [
      { href: "/search", label: "All listings" },
      { href: "/search?sort=newest", label: "Recently listed" },
      { href: "/favorites", label: "Favorites" },
      { href: "/orders", label: "My orders" },
    ],
  },
  {
    title: "Sell",
    links: [
      { href: "/seller/register", label: "Become a seller" },
      { href: "/sell", label: "Post a listing" },
      { href: "/help/seller-verification", label: "Seller verification" },
      { href: "/help/safety", label: "Selling safely" },
    ],
  },
  {
    title: "Help & Legal",
    links: [
      { href: "/help/safety", label: "Safety tips" },
      { href: "/help/how-it-works", label: "How it works" },
      { href: "/legal/terms", label: "Terms of use" },
      { href: "/legal/privacy", label: "Privacy policy" },
    ],
  },
];

export async function Footer() {
  const session=await getSession();
  if(session?.profile.role==="admin") return (
    <footer className="mt-16 border-t border-slate-800 bg-slate-900 text-slate-300">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-8 sm:px-6 lg:px-8">
        <div><Logo inverted/><p className="mt-3 text-xs text-slate-400">Administrator workspace · ReBuyz marketplace operations</p></div>
        <Link href="/admin" className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">Admin panel</Link>
      </div>
    </footer>
  );
  const visibleColumns=session?.profile.role==="seller"?columns.filter(c=>c.title!=="Marketplace"&&c.title!=="Sell"):columns;
  return (
    <footer className="mt-16 border-t border-slate-800 bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-6 lg:px-8">
        <div className="lg:col-span-2">
          <Logo inverted />
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">
            Buy and sell quality pre-owned phones, laptops, electronics, appliances, fashion and
            furniture across India — from verified sellers.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">Categories</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className="hover:text-white">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {visibleColumns.map((col) => (
          <div key={col.title}>
            <h2 className="text-sm font-semibold text-white">{col.title}</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Second-Hand Marketplace. All prices in INR (₹).</p>
        </div>
      </div>
    </footer>
  );
}
