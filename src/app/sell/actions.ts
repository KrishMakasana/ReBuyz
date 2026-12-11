"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
export async function createListingAction(fd:FormData){
 const {user,profile}=await requireRole(["seller"],"/sell");
 if(!profile.seller_verified) throw new Error("Seller verification is required.");
 const title=String(fd.get("title")||"").trim(),description=String(fd.get("description")||"").trim();
 const category_slug=String(fd.get("category_slug")||"other"),price=Number(fd.get("price")),stock=Number(fd.get("stock"));
 const originalRaw=String(fd.get("original_price")||"").trim();
 const originalPrice=originalRaw?Number(originalRaw):null;
 if(title.length<5||description.length<30||!Number.isFinite(price)||price<=0||!Number.isInteger(stock)||stock<1) throw new Error("Check title, description, price and stock.");
 if(originalPrice!==null&&(!Number.isFinite(originalPrice)||originalPrice<=price)) throw new Error("Original price must be higher than the selling price to show a discount.");
 const db:any=await createClient();
 const {data:category}=await db.from("categories").select("id").eq("slug",category_slug).maybeSingle();
 const files=fd.getAll("product_images").filter((f):f is File=>f instanceof File&&f.size>0);
 if(files.length>8) throw new Error("Upload up to 8 product photos.");
 const images:string[]=[];
 for(const file of files){
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024) throw new Error("Product photos must be JPG, PNG or WEBP and no larger than 5 MB each.");
  const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
  const path=`${user.id}/${crypto.randomUUID()}.${ext}`;
  const {error:uploadError}=await db.storage.from("product-images").upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError) throw new Error(`Product photo upload failed: ${uploadError.message}`);
  const {data:publicUrl}=db.storage.from("product-images").getPublicUrl(path);
  images.push(publicUrl.publicUrl);
 }
 const external=String(fd.get("images")||"").split(/\r?\n|,/).map(x=>x.trim()).filter(x=>/^https:\/\//i.test(x)).slice(0,8-images.length);
 images.push(...external);
 const {data,error}=await db.from("listings").insert({seller_id:user.id,category_id:category?.id||null,category_slug,title,brand:String(fd.get("brand")||"").trim(),model:String(fd.get("model")||"").trim(),description,condition:String(fd.get("condition")||"Good"),price,original_price:originalPrice,images,location:[String(fd.get("city")||""),String(fd.get("state")||"")].filter(Boolean).join(", "),stock,status:"pending_review",specs:{warranty:String(fd.get("warranty")||""),accessories:String(fd.get("accessories")||"")} }).select("id").single();
 if(error) throw new Error(error.message);
 await db.from("user_activity").insert({user_id:user.id,activity_type:"listing_submitted",description:`Submitted listing for review: ${title}`,metadata:{listing_id:data.id}});
 revalidatePath("/seller/dashboard"); revalidatePath("/admin"); redirect("/seller/dashboard?submitted=1");
}
