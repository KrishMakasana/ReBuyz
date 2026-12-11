"use client";

import {useMemo, useState} from "react";

type Props={price?:number|string|null;originalPrice?:number|string|null};
const inputClass="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
export function ListingPriceFields({price="",originalPrice=""}:Props){
 const [selling,setSelling]=useState(String(price??""));
 const [original,setOriginal]=useState(String(originalPrice??""));
 const discount=useMemo(()=>{
  const s=Number(selling),o=Number(original);
  return Number.isFinite(s)&&Number.isFinite(o)&&o>s&&s>0?Math.round((1-s/o)*100):0;
 },[selling,original]);
 return <div className="grid gap-4 sm:grid-cols-2">
  <label className="block text-sm font-semibold text-slate-700">Your selling price (₹)<input className={inputClass} name="price" type="number" min="1" step="0.01" required value={selling} onChange={e=>setSelling(e.target.value)} placeholder="Enter the price customers pay"/></label>
  <label className="block text-sm font-semibold text-slate-700">Original price before discount (₹)<input className={inputClass} name="original_price" type="number" min="1" step="0.01" value={original} onChange={e=>setOriginal(e.target.value)} placeholder="Optional"/></label>
  <div className="sm:col-span-2 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/70 p-3.5">
   {discount>0?<div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-bold text-emerald-900">{discount}% customer discount</p><p className="mt-0.5 text-xs text-emerald-800">Customers see ₹{Number(selling).toLocaleString("en-IN")} instead of ₹{Number(original).toLocaleString("en-IN")}.</p></div><span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">SAVE {discount}%</span></div>:<p className="text-xs text-slate-600">Add an original price higher than your selling price to display a discount on your product.</p>}
  </div>
 </div>
}
