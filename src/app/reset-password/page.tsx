import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/PasswordForms";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Choose a new password" };
export default function ResetPasswordPage() {
  return <AuthShell title="Choose a new password" subtitle="Enter and confirm your new password."
    footer={<Link href="/login" className="font-semibold text-emerald-700 hover:underline">Back to sign in</Link>}>
    <ResetPasswordForm disabled={!isSupabaseConfigured} />
  </AuthShell>;
}
