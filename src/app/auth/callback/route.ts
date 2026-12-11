import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { safeNextPath } from "@/lib/auth/redirect";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

/**
 * Handles links from Supabase Auth emails (sign-up confirmation, password
 * recovery). Supports both the PKCE `code` flow and the `token_hash` flow.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const fail = (reason: string) =>
    NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(reason)}`);

  if (!isSupabaseConfigured) return fail("not_configured");

  const supabase = await createClient();
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return fail("link_invalid");
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) return fail("link_invalid");
  } else {
    return fail("link_invalid");
  }

  // If the account was created from the combined seller onboarding form,
  // submit its saved application only after Supabase has authenticated the user.
  if (next === "/seller/apply") {
    const { data: { user } } = await supabase.auth.getUser();
    const application = user?.user_metadata?.seller_application;
    if (user && application && typeof application === "object") {
      const { error } = await supabase.rpc("submit_seller_application", {
        p_seller_type: String(application.seller_type || "individual"),
        p_categories: Array.isArray(application.categories) ? application.categories : [],
        p_business_name: String(application.business_name || ""),
        p_phone: String(application.phone || ""),
        p_address_line1: String(application.address_line1 || ""),
        p_address_line2: String(application.address_line2 || ""),
        p_city: String(application.city || ""),
        p_state: String(application.state || ""),
        p_postal_code: String(application.postal_code || ""),
        p_gstin: String(application.gstin || ""),
        p_website: String(application.website || ""),
        p_seller_note: String(application.seller_note || ""),
      });
      if (error) return NextResponse.redirect(`${origin}/seller/register?application_error=1`);
      await supabase.auth.updateUser({ data: { seller_application: null } });
      return NextResponse.redirect(`${origin}/seller/apply?submitted=1`);
    }
  }

  const dest = type === "recovery" ? "/reset-password" : next;
  return NextResponse.redirect(`${origin}${dest}`);
}
