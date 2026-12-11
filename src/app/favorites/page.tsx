import type {Metadata} from "next";
import {redirect} from "next/navigation";
import Link from "next/link";
import {requireUser} from "@/lib/auth/session";
import {createClient} from "@/lib/supabase/server";
export const metadata:Metadata={title:"Saved products"};
export default async function FavoritesPage(){
 const {user,profile}=await requireUser("/favorites");
 if(profile.role==="admin") redirect("/admin");
 if(profile.role==="seller") redirect("/seller/dashboard");
 const db:any=await createClient();
 const {data,error}=await db.from("wishlists").select("id,created_at,listing_id,listings(id,title,brand,price,images,status,location)").eq("user_id",user.id).order("created_at",{ascending:false});
 if(error) throw new Error(error.message);
 return <main className="min-h-screen bg-slate-50 px-4 py-10"><div className="mx-auto max-w-5xl"><h1 className="text-3xl font-bold text-slate-950">Saved products</h1><p className="mt-2 text-slate-600">Your personal wishlist.</p>{!data?.length?<div className="mt-7 rounded-2xl border border-slate-200 bg-white p-8 text-center"><p className="font-semibold text-slate-900">No saved products yet</p><p className="mt-2 text-sm text-slate-500">Save products you like and return to them here.</p><Link href="/search" className="mt-5 inline-block rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white">Browse products</Link></div>:<div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.map((x:any)=>{const l=Array.isArray(x.listings)?x.listings[0]:x.listings;return l?<Link href={`/products/${l.id}`} key={x.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white hover:border-emerald-300">{l.images?.[0]?<img src={l.images[0]} alt="" className="h-48 w-full object-cover"/>:<div className="h-48 bg-slate-100"/>}<div className="p-4"><p className="font-semibold text-slate-900">{l.title}</p><p className="mt-1 text-lg font-bold text-emerald-700">₹{Number(l.price).toLocaleString("en-IN")}</p><p className="mt-1 text-xs text-slate-500">{l.status==="approved"?"Available":l.status}</p></div></Link>:null})}</div>}</div></main>
}
