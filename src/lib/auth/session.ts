import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type Role = "customer" | "seller" | "admin";

export type MarketplaceProfile = {
  id: string; email: string; full_name: string; role: Role;
  avatar_url: string | null; phone: string | null; bio: string | null;
  store_name: string | null; store_description: string | null;
  seller_verified: boolean; verification_status: "none" | "pending" | "verified" | "rejected";
  created_at: string; updated_at: string; account_status: "active" | "suspended"; suspension_reason: string | null;
};

export interface Session {
  user: User;
  profile: MarketplaceProfile;
}

/**
 * Returns the signed-in user and their profile, or null.
 * The role comes from the `profiles` table (RLS: own row only) — never from
 * cookies, JWT metadata, or the request.
 * Cached per request so layouts and pages can call it freely.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile) return null;
  return { user, profile: profile as unknown as MarketplaceProfile };
});

/** Redirects to /login when not signed in. Suspended accounts are signed out of protected pages. */
export async function requireUser(next = "/account"): Promise<Session> {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (session.profile.account_status === "suspended") {
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/login?suspended=1");
  }
  return session;
}

/** Server-side role gate. Renders the 403 page for authenticated users with the wrong role. */
export async function requireRole(roles: Role[], next = "/account"): Promise<Session> {
  const session = await requireUser(next);
  if (!roles.includes(session.profile.role)) redirect("/forbidden");
  return session;
}

export function roleLabel(profile: Pick<MarketplaceProfile, "role" | "verification_status">): string {
  if (profile.role === "admin") return "Administrator";
  if (profile.role === "seller") {
    const s = profile.verification_status;
    return s === "verified" ? "Seller" : `Seller (${s})`;
  }
  return "Buyer";
}
