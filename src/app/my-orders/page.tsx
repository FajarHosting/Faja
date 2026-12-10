"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, PackageCheck, RefreshCw } from "lucide-react";
type Entry={orderNo:string;token:string;status?:string;total?:number;createdAt?:string};
export default function MyOrders(){
 const [items,setItems]=useState<Entry[]>([]),[loading,setLoading]=useState(true);
 async function load(){
  setLoading(true);const entries:Entry[]=[];
  for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(!key||!key.startsWith("fajar-order-token:"))continue;const orderNo=key.slice("fajar-order-token:".length),token=localStorage.getItem(key)||"";if(orderNo&&token)entries.push({orderNo,token});}
  const results: Array<Entry | null> = await Promise.all(entries.map(async (entry): Promise<Entry | null> => {
   try {
    const r = await fetch(`/api/orders/${encodeURIComponent(entry.orderNo)}`, {
     headers: { Authorization: `Bearer ${entry.token}` },
     cache: "no-store"
    });
    if (!r.ok) return null;
    const d: { order?: { paymentStatus?: string; total?: number; createdAt?: string } } = await r.json();
    if (!d.order) return null;
    return {
     orderNo: entry.orderNo,
     token: entry.token,
     status: d.order.paymentStatus,
     total: d.order.total,
     createdAt: d.order.createdAt
    };
   } catch {
    return null;
   }
  }));
  const validResults: Entry[] = results.filter((entry): entry is Entry => entry !== null);
  validResults.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  setItems(validResults);
  setLoading(false);
 }
 useEffect(()=>{void load();},[]);
 const money=(n:number)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n||0);
 return <main className="min-h-screen bg-[#070b14] px-4 py-8 text-white sm:px-8"><div className="mx-auto max-w-3xl"><div className="flex items-center justify-between"><Link href="/" className="inline-flex items-center gap-2 text-xs text-slate-400"><ArrowLeft size={15}/> Kembali ke toko</Link><button onClick={()=>void load()} className="rounded-xl bg-white/10 p-3" aria-label="Muat ulang"><RefreshCw size={16}/></button></div><div className="mt-8 flex items-center gap-3"><div className="rounded-xl bg-blue-500/10 p-3 text-blue-300"><PackageCheck/></div><div><h1 className="text-2xl font-black">Pesanan di perangkat ini</h1><p className="mt-1 text-xs text-slate-400">Riwayat hanya berasal dari browser dan perangkat ini.</p></div></div>{loading?<p className="mt-8 text-sm text-slate-400">Memuat riwayat...</p>:items.length?<div className="mt-6 space-y-3">{items.map(item=><Link key={item.orderNo} href={`/order/${encodeURIComponent(item.orderNo)}`} className="block rounded-2xl bg-[#0d1523] p-5 transition hover:bg-[#121e30]"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-mono text-sm font-bold">{item.orderNo}</p><p className="mt-1 text-xs text-slate-500">{item.createdAt?new Date(item.createdAt).toLocaleString("id-ID"):""}</p></div><span className="rounded-full bg-blue-500/10 px-3 py-1 text-[10px] text-blue-200">{item.status}</span></div><p className="mt-4 text-lg font-black">{money(item.total||0)}</p><p className="mt-2 text-xs text-blue-300">Buka detail dan akses pesanan →</p></Link>)}</div>:<div className="mt-8 rounded-2xl border border-dashed border-white/10 p-8 text-center"><p className="font-bold">Belum ada pesanan tersimpan di browser ini</p><p className="mt-2 text-xs leading-6 text-slate-400">Pesanan yang dibuat dari perangkat atau browser lain tidak akan muncul di sini.</p><Link href="/" className="mt-5 inline-flex rounded-xl bg-blue-600 px-4 py-3 text-xs font-bold">Belanja sekarang</Link></div>}</div></main>;
}
