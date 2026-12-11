import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/PasswordForms";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Forgot password" };
export default function ForgotPasswordPage() {
  return <AuthShell title="Reset your password" subtitle="We’ll email you a secure password reset link."
    footer={<Link href="/login" className="font-semibold text-emerald-700 hover:underline">Back to sign in</Link>}>
    <ForgotPasswordForm disabled={!isSupabaseConfigured} />
  </AuthShell>;
}
