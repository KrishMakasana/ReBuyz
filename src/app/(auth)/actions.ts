"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { SITE_URL, isSupabaseConfigured } from "@/lib/supabase/env";
import { safeNextPath } from "@/lib/auth/redirect";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  type FormState,
} from "@/lib/validation/auth";

const NOT_CONFIGURED: FormState = {
  ok: false,
  message: "Authentication is not configured yet. Add your Supabase keys to .env.local.",
};

function formValues(fd: FormData, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "")]));
}

function fail(error: z.ZodError, values?: Record<string, string>): FormState {
  return {
    ok: false,
    message: "Please fix the highlighted fields.",
    fieldErrors: z.flattenError(error).fieldErrors as FormState["fieldErrors"],
    values,
  };
}

// ---------------------------------------------------------------------------
export async function signInAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const values = formValues(fd, ["email"]);
  const parsed = signInSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return fail(parsed.error, values);

  const supabase: any = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Do not reveal whether the email exists.
    const unconfirmed = error.code === "email_not_confirmed";
    return {
      ok: false,
      values,
      message: unconfirmed
        ? "Please confirm your email address first — check your inbox for the verification link."
        : error.status === 429
          ? "Too many attempts. Please wait a moment and try again."
          : "Incorrect email or password.",
    };
  }

  revalidatePath("/", "layout");
  const { data: signedIn } = await supabase.auth.getUser();
  const { data: profile } = signedIn.user
    ? await supabase.from("profiles").select("role").eq("id", signedIn.user.id).single()
    : { data: null };
  const { data: fullProfile } = signedIn.user
    ? await supabase.from("profiles").select("role,account_status,verification_status").eq("id", signedIn.user.id).single()
    : { data: null };
  if (fullProfile?.account_status === "suspended") {
    await supabase.auth.signOut();
    return { ok: false, values, message: "This account is suspended. Please contact marketplace support." };
  }
  if (fullProfile?.verification_status === "pending") {
    // Keep pending applicants signed in so they can view their seller application.
    // Seller privileges remain disabled until an administrator approves them.
    redirect("/seller/apply?status=pending");
  }
  if (signedIn.user) {
    await supabase.from("profiles").update({ last_active_at: new Date().toISOString() }).eq("id", signedIn.user.id);
    await supabase.from("user_activity").insert({ user_id: signedIn.user.id, activity_type: "login", description: "Signed in to marketplace" });
  }
  const requestedNext = fd.get("next");
  redirect(requestedNext ? safeNextPath(requestedNext) : fullProfile?.role === "admin" ? "/admin" : fullProfile?.role === "seller" ? "/seller/dashboard" : "/account");
}

// ---------------------------------------------------------------------------
export async function signUpAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const values = formValues(fd, ["fullName", "email", "phone"]);
  const sellerIntent = String(fd.get("accountIntent") || "customer") === "seller";
  const parsed = signUpSchema.safeParse({
    fullName: fd.get("fullName"),
    email: fd.get("email"),
    phone: fd.get("phone") ?? "",
    password: fd.get("password"),
    confirmPassword: fd.get("confirmPassword"),
    terms: fd.get("terms") ?? undefined,
  });
  if (!parsed.success) return fail(parsed.error, values);

  const { fullName, email, phone, password } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${SITE_URL}/auth/callback?next=${sellerIntent ? "/seller/apply" : "/account"}`,
      // Seller intent controls onboarding, not permissions. All new accounts
      // remain customers until an administrator approves their seller application.
      data: { full_name: fullName, phone, role: "customer", account_type: sellerIntent ? "seller" : "customer", seller_registration_intent: sellerIntent },
    },
  });

  if (error) {
    if (error.code === "weak_password") {
      return { ok: false, values, fieldErrors: { password: [error.message] }, message: "Please choose a stronger password." };
    }
    if (error.status === 429) {
      return { ok: false, values, message: "Too many sign-up attempts. Please try again later." };
    }
    if (error.code !== "user_already_exists") {
      console.error("signUp failed", error.code, error.status);
      return { ok: false, values, message: "We couldn't create your account. Please try again." };
    }
  }

  // Email confirmation disabled → session returned immediately.
  if (data?.session) {
    revalidatePath("/", "layout");
    redirect(sellerIntent ? "/seller/apply" : "/account?welcome=1");
  }

  // Same response whether or not the email already exists (prevents account enumeration).
  return {
    ok: true,
    message: `If ${email} can be registered, we've sent a confirmation link to it. Open it to activate your account.`,
  };
}

// ---------------------------------------------------------------------------
export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/");
}

// ---------------------------------------------------------------------------
export async function forgotPasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const values = formValues(fd, ["email"]);
  const parsed = forgotPasswordSchema.safeParse({ email: fd.get("email") });
  if (!parsed.success) return fail(parsed.error, values);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${SITE_URL}/auth/callback?next=/reset-password`,
  });
  if (error?.status === 429) {
    return { ok: false, values, message: "Too many requests. Please wait a few minutes and try again." };
  }
  if (error) console.error("resetPasswordForEmail failed", error.code, error.status);

  // Generic response regardless of whether the account exists.
  return {
    ok: true,
    message: "If an account exists for that email, a password reset link is on its way.",
  };
}

// ---------------------------------------------------------------------------
export async function resetPasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const parsed = resetPasswordSchema.safeParse({
    password: fd.get("password"),
    confirmPassword: fd.get("confirmPassword"),
  });
  if (!parsed.success) return fail(parsed.error);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, message: "Your reset link has expired. Please request a new one." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") {
      return { ok: false, fieldErrors: { password: ["Choose a password different from your current one."] } };
    }
    if (error.code === "weak_password") {
      return { ok: false, fieldErrors: { password: [error.message] } };
    }
    console.error("updateUser(password) failed", error.code, error.status);
    return { ok: false, message: "We couldn't update your password. Please try again." };
  }

  revalidatePath("/", "layout");
  redirect("/account?password=updated");
}
