"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CATEGORIES } from "@/lib/categories";

interface Props {
  variant?: "header" | "hero";
}

/**
 * Search bar that works as a plain GET form (no-JS friendly) and is enhanced
 * with client-side navigation when JavaScript is available.
 */
export function SearchBar({ variant = "header" }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState(params.get("category") ?? "");

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = new URLSearchParams();
    if (q.trim()) next.set("q", q.trim());
    if (category) next.set("category", category);
    router.push(`/search${next.size ? `?${next}` : ""}`);
  }

  const hero = variant === "hero";

  return (
    <form
      action="/search"
      method="get"
      role="search"
      onSubmit={onSubmit}
      className={`flex w-full items-stretch overflow-hidden rounded-xl border bg-white ${
        hero
          ? "border-transparent shadow-xl shadow-emerald-900/10 ring-1 ring-slate-200"
          : "border-slate-300 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/20"
      }`}
    >
      <label htmlFor={`cat-${variant}`} className="sr-only">
        Category
      </label>
      <select
        id={`cat-${variant}`}
        name="category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className={`hidden border-r border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none sm:block ${
          hero ? "py-4" : "py-2"
        }`}
      >
        <option value="">All categories</option>
        {CATEGORIES.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
      <label htmlFor={`q-${variant}`} className="sr-only">
        Search products
      </label>
      <input
        id={`q-${variant}`}
        name="q"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        maxLength={100}
        placeholder={hero ? "Search phones, laptops, furniture and more…" : "Search products, brands…"}
        className={`min-w-0 flex-1 bg-transparent px-4 text-slate-900 placeholder:text-slate-400 outline-none ${
          hero ? "py-4 text-base" : "py-2 text-sm"
        }`}
      />
      <button
        type="submit"
        className={`flex items-center gap-2 bg-emerald-600 font-medium text-white transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
          hero ? "px-6 text-base" : "px-4 text-sm"
        }`}
      >
        <Search className="h-4 w-4" aria-hidden />
        <span className={hero ? "" : "hidden md:inline"}>Search</span>
      </button>
    </form>
  );
}
