"use client";

import { usePathname } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";
import { CategoryIcon } from "@/components/category/CategoryIcon";

export function CategoryNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Categories" className="border-t border-slate-100">
      <ul className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
        <li>
          <a
            href="/search"
            className={`flex items-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition ${
              pathname === "/search"
                ? "bg-emerald-50 text-emerald-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            All listings
          </a>
        </li>
        {CATEGORIES.map((c) => {
          const href = `/category/${c.slug}`;
          const active = pathname === href;
          return (
            <li key={c.slug}>
              <a
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <CategoryIcon name={c.icon} className="h-4 w-4" />
                {c.name}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
