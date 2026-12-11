import Link from "next/link";
import { Recycle } from "lucide-react";

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link
      href="/"
      className="flex shrink-0 items-center gap-2"
      aria-label="Second-Hand Marketplace home"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
        <Recycle className="h-5 w-5" aria-hidden />
      </span>
      <span className="leading-tight">
        <span
          className={`block text-base font-extrabold tracking-tight ${inverted ? "text-white" : "text-slate-900"}`}
        >
          Second-Hand
        </span>
        <span
          className={`-mt-0.5 block text-[11px] font-semibold uppercase tracking-[0.18em] ${inverted ? "text-emerald-300" : "text-emerald-600"}`}
        >
          Marketplace
        </span>
      </span>
    </Link>
  );
}
