import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { GuestSellerRegistration } from "@/components/seller/GuestSellerRegistration";

export const metadata = { title: "Become a seller | ReBuyz" };

export default async function SellerRegisterPage() {
  const session = await getSession();
  if (session?.profile.role === "admin") redirect("/admin");
  if (session?.profile.role === "seller" && session.profile.seller_verified) redirect("/seller/dashboard");
  if (session) redirect("/seller/apply");

  // Guests see the same seller onboarding form; account creation is included
  // at the end of that flow instead of sending them to the generic register page.
  return <GuestSellerRegistration />;
}
