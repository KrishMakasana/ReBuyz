"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {requireUser} from "@/lib/auth/session";
import {createClient} from "@/lib/supabase/server";
import {SITE_URL} from "@/lib/supabase/env";

export async function submitSellerApplication(fd:FormData){
 const {user,profile}=await requireUser("/seller/apply");
 if(profile.role!=="customer") throw new Error("Only customer accounts can apply to become sellers.");
 const categories=fd.getAll("categories").map(String).filter(Boolean);
 if(!categories.length) throw new Error("Select at least one product category.");
 const phone=String(fd.get("phone")||"").trim()||profile.phone||"";
 const postal=String(fd.get("postal_code")||"").trim();
 if(!/^\d{6}$/.test(postal)) throw new Error("Enter a valid 6-digit PIN code.");
 const db:any=await createClient();
 const {error}=await db.rpc("submit_seller_application",{
  p_seller_type:String(fd.get("seller_type")||"individual"),
  p_categories:categories,
  p_business_name:String(fd.get("business_name")||"").trim(),
  p_phone:phone,
  p_address_line1:String(fd.get("address_line1")||"").trim(),
  p_address_line2:String(fd.get("address_line2")||"").trim(),
  p_city:String(fd.get("city")||"").trim(),
  p_state:String(fd.get("state")||"").trim(),
  p_postal_code:postal,
  p_gstin:String(fd.get("gstin")||"").trim().toUpperCase(),
  p_website:String(fd.get("website")||"").trim(),
  p_seller_note:String(fd.get("seller_note")||"").trim()
 });
 if(error) throw new Error(error.message);
 revalidatePath("/admin");revalidatePath("/seller/apply");
 redirect("/seller/apply?submitted=1");
}

// Guest seller onboarding: create the customer login and retain the application
// until the email-confirmation callback can submit it under the authenticated user.
export async function registerSellerAndApply(_prev: import("@/lib/validation/auth").FormState, fd: FormData): Promise<import("@/lib/validation/auth").FormState> {
 const { signUpSchema } = await import("@/lib/validation/auth");
 const values = Object.fromEntries(["full_name","email","phone"].map(k=>[k,String(fd.get(k)||"")]));
 const parsed = signUpSchema.safeParse({
  fullName: fd.get("full_name"), email: fd.get("email"), phone: fd.get("phone"),
  password: fd.get("password"), confirmPassword: fd.get("confirmPassword"), terms: fd.get("terms") || undefined,
 });
 if(!parsed.success) {
  const fieldErrors: Record<string,string[]> = {};
  for (const issue of parsed.error.issues) {
   const key = String(issue.path[0] || "form");
   const mappedKey = key === "fullName" ? "full_name" : key;
   (fieldErrors[mappedKey] ||= []).push(issue.message);
  }
  return {ok:false,values,message:"Please check your account details and try again.",fieldErrors:fieldErrors as import("@/lib/validation/auth").FormState["fieldErrors"]};
 }
 const categories=fd.getAll("categories").map(String).filter(Boolean);
 if(!categories.length) return {ok:false,values,message:"Select at least one product category.",fieldErrors:{categories:["Select at least one product category."]}};
 const postal=String(fd.get("postal_code")||"").trim();
 if(!/^\d{6}$/.test(postal)) return {ok:false,values,message:"Enter a valid 6-digit PIN code.",fieldErrors:{postal_code:["Enter a valid 6-digit PIN code."]}};
 const address=String(fd.get("address_line1")||"").trim();
 const city=String(fd.get("city")||"").trim();
 const state=String(fd.get("state")||"").trim();
 if(address.length<5||city.length<2||state.length<2) return {ok:false,values,message:"Complete your business address before submitting."};
 const application={
  seller_type:String(fd.get("seller_type")||"individual"), categories,
  business_name:String(fd.get("business_name")||"").trim(), phone:parsed.data.phone||"",
  address_line1:address,address_line2:String(fd.get("address_line2")||"").trim(),city,state,postal_code:postal,
  gstin:String(fd.get("gstin")||"").trim().toUpperCase(),website:String(fd.get("website")||"").trim(),
  seller_note:String(fd.get("seller_note")||"").trim(),
 };
 const db:any=await createClient();
 const {data,error}=await db.auth.signUp({
  email:parsed.data.email,password:parsed.data.password,
  options:{
   emailRedirectTo:`${SITE_URL}/auth/callback?next=%2Fseller%2Fapply`,
   data:{full_name:parsed.data.fullName,phone:parsed.data.phone,role:"customer",account_type:"seller",seller_registration_intent:true,seller_application:application},
  },
 });
 if(error){
  if(error.code==="weak_password") return {ok:false,values,message:"Please choose a stronger password.",fieldErrors:{password:[error.message]}};
  if(error.status===429) return {ok:false,values,message:"Too many registration attempts. Please wait and try again."};
  return {ok:false,values,message:"We couldn't create this seller account. If you already registered, sign in and submit your seller application."};
 }
 if(data.session){
  const {error:appError}=await db.rpc("submit_seller_application",{
   p_seller_type:application.seller_type,p_categories:application.categories,p_business_name:application.business_name,
   p_phone:application.phone,p_address_line1:application.address_line1,p_address_line2:application.address_line2,
   p_city:application.city,p_state:application.state,p_postal_code:application.postal_code,p_gstin:application.gstin,
   p_website:application.website,p_seller_note:application.seller_note,
  });
  if(appError) return {ok:false,values,message:appError.message};
  redirect("/seller/apply?submitted=1");
 }
 return {ok:true,message:`We sent a confirmation link to ${parsed.data.email}. Confirm your email to submit your seller application and activate your account.`};
}
