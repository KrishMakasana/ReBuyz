import type { Metadata } from "next";
import { notFound } from "next/navigation";

const PAGES: Record<string, { title: string; sections: { heading: string; body: string }[] }> = {
  safety: {
    title: "Safety tips",
    sections: [
      { heading: "Meet in public", body: "When inspecting items in person, meet in a busy public place during daytime." },
      { heading: "Inspect before paying", body: "Check the item works as described. For phones, verify the IMEI and that it is not locked to an account." },
      { heading: "Protect your information", body: "Never share OTPs, UPI PINs or bank passwords. Our team will never ask for them." },
      { heading: "Report suspicious activity", body: "Use the report button on any listing that seems fraudulent. Reports go to our admin moderation queue." },
    ],
  },
  "how-it-works": {
    title: "How it works",
    sections: [
      { heading: "Buyers", body: "Create a customer account, browse listings, save favorites, message sellers and place orders. Your order history is always available in your account." },
      { heading: "Sellers", body: "Apply with your contact, store, business address and product-category details. Once an admin approves you, you can publish listings. Seller accounts cannot purchase items." },
      { heading: "Admins", body: "Admins review seller applications, moderate listings and reports, and oversee orders. Every administrative action is recorded in an audit log." },
    ],
  },
  "seller-verification": {
    title: "Seller verification",
    sections: [
      { heading: "What we collect", body: "Full name, email, phone, seller type, store name, categories you plan to sell in, business address and optional business details such as GSTIN and website." },
      
      { heading: "Review outcome", body: "Applications are approved or rejected by an admin. If rejected, you will see the reason and, where permitted, can correct your details and resubmit." },
    ],
  },
};

type Params = Promise<{ slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  return { title: PAGES[slug]?.title ?? "Help" };
}

export default async function HelpPage({ params }: { params: Params }) {
  const { slug } = await params;
  const page = PAGES[slug];
  if (!page) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="text-sm font-semibold text-emerald-700">Help centre</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{page.title}</h1>
      <div className="mt-8 space-y-6">
        {page.sections.map((s) => (
          <section key={s.heading} className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-semibold text-slate-900">{s.heading}</h2>
            <p className="mt-2 leading-7 text-slate-600">{s.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
