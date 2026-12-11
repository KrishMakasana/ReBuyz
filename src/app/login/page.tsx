import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { safeNextPath } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Sign in" };
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const rawError = Array.isArray(params.error) ? params.error[0] : params.error;
  const rawSuspended = Array.isArray(params.suspended) ? params.suspended[0] : params.suspended;
  const rawPending = Array.isArray(params.seller_pending) ? params.seller_pending[0] : params.seller_pending;
  const message = rawPending === "1" ? "Your seller application was submitted. You can sign in to seller tools after an administrator approves it." : rawSuspended === "1" ? "This account is suspended. Contact marketplace support for assistance." : rawError === "link_invalid"
    ? "That email link is invalid or has expired. Please request a new one."
    : rawError === "not_configured" ? "Authentication is not configured. Add your Supabase project keys."
    : undefined;
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your SecondHand Marketplace account."
      footer={<>New here? <Link href="/register" className="font-semibold text-emerald-700 hover:underline">Create a buyer account</Link><br/>Want to sell? <Link href="/seller/register" className="font-semibold text-emerald-700 hover:underline">Register as a seller</Link></>}>
      <LoginForm next={rawNext ? safeNextPath(rawNext) : ""} disabled={!isSupabaseConfigured} initialMessage={message} />
    </AuthShell>
  );
}
