import type { Metadata } from "next";
import { notFound } from "next/navigation";

const PAGES: Record<string, string> = {
  terms: "Terms of use",
  privacy: "Privacy policy",
};

type Params = Promise<{ slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  return { title: PAGES[slug] ?? "Legal" };
}

export default async function LegalPage({ params }: { params: Params }) {
  const { slug } = await params;
  const title = PAGES[slug];
  if (!title) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
      <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        This document has not been published yet. The final {title.toLowerCase()} must be drafted and
        reviewed by a qualified legal professional before the marketplace goes live.
      </p>
    </article>
  );
}
