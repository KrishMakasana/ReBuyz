"use client";

import { useState } from "react";
import { ProductImage } from "./ProductImage";

export function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const [active, setActive] = useState(0);
  const list = images.length ? images : [""];

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
        <ProductImage
          key={list[active]}
          src={list[active]}
          alt={`${title} – photo ${active + 1} of ${list.length}`}
          sizes="(min-width: 1024px) 60vw, 100vw"
          priority
        />
      </div>
      {list.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto" role="list" aria-label="Product photos">
          {list.map((src, i) => (
            <li key={src + i}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-pressed={i === active}
                className={`relative h-20 w-24 overflow-hidden rounded-xl border-2 bg-slate-100 ${
                  i === active ? "border-emerald-600" : "border-transparent opacity-75 hover:opacity-100"
                }`}
              >
                <ProductImage src={src} alt="" sizes="96px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
