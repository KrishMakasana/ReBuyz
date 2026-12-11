import Link from "next/link";
import { Construction } from "lucide-react";

interface Props {
  title: string;
  stage: string;
  description: string;
  points?: string[];
}

/**
 * Honest placeholder for routes whose backend is not implemented yet.
 * Never simulates functionality.
 */
export function ComingSoon({ title, stage, description, points }: Props) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <Construction className="h-7 w-7" aria-hidden />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-amber-700">
          Not yet available · {stage}
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        <p className="mt-3 text-slate-600">{description}</p>
        {points && (
          <ul className="mx-auto mt-6 max-w-md space-y-2 text-left text-sm text-slate-600">
            {points.map((p) => (
              <li key={p} className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                {p}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Back to home
          </Link>
          <Link
            href="/search"
            className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Browse listings
          </Link>
        </div>
      </div>
    </div>
  );
}
