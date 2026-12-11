"use client";
export function ReceiptPrintButton(){return <button type="button" onClick={()=>window.print()} className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white print:hidden">Print / save PDF</button>}
