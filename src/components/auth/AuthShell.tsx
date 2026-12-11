import type { ReactNode } from "react";
import { KeyRound } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="bg-gradient-to-b from-emerald-50/60 to-white">
      <div className="mx-auto flex max-w-md flex-col px-4 py-12 sm:py-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
          {!isSupabaseConfigured && <NotConfiguredNotice />}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>}
      </div>
    </div>
  );
}

export function NotConfiguredNotice() {
  return (
    <div className="mt-4 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
      <KeyRound className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p>
        Authentication isn’t configured yet. Set <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
        and <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
        <code className="font-mono text-xs">.env.local</code> and restart the server.
      </p>
    </div>
  );
}
