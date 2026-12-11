import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Create account" };
export default async function RegisterPage({searchParams}:{searchParams?:Promise<{account?:string}>}) {
  const params = searchParams ? await searchParams : {};
  const sellerIntent = params.account === "seller";
  if (sellerIntent) redirect("/seller/register");
  return <AuthShell title={sellerIntent ? "Register as a seller" : "Create your account"} subtitle={sellerIntent ? "Create your account, then submit your store details for marketplace approval." : "Join the marketplace to save items and contact sellers."}
    footer={<>{!sellerIntent && <>Want to sell on ReBuyz? <Link href="/seller/register" className="font-semibold text-emerald-700 hover:underline">Register as a seller</Link><br/></>}Already have an account? <Link href="/login" className="font-semibold text-emerald-700 hover:underline">Sign in</Link></>}>
    <RegisterForm disabled={!isSupabaseConfigured} intent={sellerIntent ? "seller" : "customer"} />
  </AuthShell>;
}
