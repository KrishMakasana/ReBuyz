"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Heart, Menu, Plus, Store, UserRound, X } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { CategoryIcon } from "@/components/category/CategoryIcon";
import { Logo } from "./Logo";

export function MobileMenu({ role = "guest" }: { role?: "guest" | "customer" | "seller" | "admin" | "applicant" }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);

  // Close on navigation.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="-ml-2 rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
      >
        <Menu className="h-6 w-6" aria-hidden />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" id="mobile-menu">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute inset-y-0 left-0 flex w-80 max-w-[85%] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <Logo />
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-2 py-4">
              {role !== "admin" && <>
                <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Categories</p>
                <ul>
                  {CATEGORIES.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/category/${c.slug}`} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100">
                        <CategoryIcon name={c.icon} className="h-5 w-5 text-emerald-600" />
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>}
              <p className="mt-6 px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Account
              </p>
              <ul>
                {(role === "admin"
                  ? [{ href: "/admin", label: "Admin panel", Icon: Store }]
                  : role === "applicant"
                  ? [{ href: "/seller/apply", label: "Seller application", Icon: Store }]
                  : role === "seller"
                  ? [{ href: "/seller/dashboard", label: "Seller dashboard", Icon: Store }, { href: "/sell", label: "Post a listing", Icon: Plus }]
                  : role === "customer"
                    ? [{ href: "/account", label: "My account", Icon: UserRound }, { href: "/cart", label: "Shopping cart", Icon: Plus }, { href: "/favorites", label: "Favorites", Icon: Heart }, { href: "/orders", label: "My orders", Icon: Store }, { href: "/seller/register", label: "Become a seller", Icon: Plus }]
                    : [{ href: "/login", label: "Login / Register", Icon: UserRound }, { href: "/favorites", label: "Favorites", Icon: Heart }, { href: "/seller/register", label: "Become a seller", Icon: Store }]
                ).map(({ href, label, Icon }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Icon className="h-5 w-5 text-slate-500" aria-hidden />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
