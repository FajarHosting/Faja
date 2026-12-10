"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Clock, PackageCheck, RefreshCw, ShieldCheck } from "lucide-react";

type OrderData = {
  orderNo: string;
  customer?: { name?: string };
  items: Array<{ name: string; variantName?: string; quantity: number; lineTotal: number }>;
  total: number;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
};
type DeliveredCredential = { productName: string; credential: string };

export default function TrackOrder({ params }: { params: Promise<{ orderNo: string }> }) {
  const [orderNo, setOrderNo] = useState("");
  const [token, setToken] = useState("");
  const [data, setData] = useState<OrderData | null>(null);
  const [credentials, setCredentials] = useState<DeliveredCredential[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    params.then(({ orderNo: value }) => {
      setOrderNo(value);
      const key = `fajar-order-token:${value}`;
      const saved = localStorage.getItem(key) || sessionStorage.getItem(key) || "";
      if (saved) localStorage.setItem(key, saved);
      setToken(saved);
    });
  }, [params]);

  const load = useCallback(async () => {
    if (!token || !orderNo) {
      setError("Data akses pesanan tidak ditemukan di browser ini. Buka kembali halaman checkout dari perangkat yang digunakan saat membeli atau hubungi admin.");
      return;
    }
    setBusy(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const response = await fetch(`/api/orders/${encodeURIComponent(orderNo)}`, { headers });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Gagal memuat pesanan.");
      setData(result.order);
      setError("");
      if (result.order.paymentStatus === "PAID") {
        const deliveryResponse = await fetch(`/api/orders/${encodeURIComponent(orderNo)}/delivery`, { headers });
        const delivery = await deliveryResponse.json();
        if (deliveryResponse.ok) setCredentials(delivery.credentials || []);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat pesanan.");
    } finally {
      setBusy(false);
    }
  }, [orderNo, token]);

  useEffect(() => {
    if (orderNo && token) void load();
  }, [orderNo, token, load]);

  return <main className="min-h-screen bg-[#070b14] px-5 py-12 text-white">
    <div className="mx-auto max-w-2xl">
      <Link href="/" className="inline-flex items-center gap-2 text-xs text-slate-500"><ArrowLeft size={14}/> Storefront</Link>
      <div className="mt-8 rounded-3xl border border-white/10 bg-[#0d1523] p-7">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300"><PackageCheck/></div>
        <h1 className="mt-5 text-2xl font-black">Lacak pesanan</h1>
        <p className="mt-2 text-xs leading-6 text-slate-500">Akses pesanan dilindungi token rahasia yang disimpan secara lokal di browser perangkat saat checkout. Token tidak dikirim melalui URL.</p>
        {!token && <p className="mt-5 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-4 text-xs leading-6 text-amber-100">Sesi akses tidak ditemukan. Jika browser atau sesi sebelumnya sudah ditutup, hubungi admin melalui WhatsApp dan siapkan nomor order untuk proses bantuan.</p>}
        <button onClick={load} disabled={busy || !token} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold disabled:opacity-40">
          <RefreshCw size={15}/>{busy ? "Memuat..." : "Perbarui status pesanan"}
        </button>
        {error && <p className="mt-4 text-xs text-rose-300">{error}</p>}
        {data && <>
          <div className="mt-6 rounded-2xl border border-white/10 p-5">
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-[10px] text-slate-500">NOMOR ORDER</p><p className="mt-1 font-mono font-bold">{data.orderNo}</p></div>
              <span className="rounded-full bg-blue-500/10 px-3 py-1 text-[10px] text-blue-200">{data.orderStatus}</span>
            </div>
            <div className="mt-5 flex items-center gap-2 text-xs text-slate-400"><ShieldCheck size={15}/> Pembayaran: {data.paymentStatus}</div>
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-400"><Clock size={15}/> Dibuat: {new Date(data.createdAt).toLocaleString("id-ID")}</div>
            <div className="mt-5 space-y-3 border-t border-white/10 pt-4">
              {data.items.map((item, index) => <div key={index} className="flex justify-between gap-4 text-xs"><span>{item.name}{item.variantName ? ` · ${item.variantName}` : ""} × {item.quantity}</span><b>Rp {Number(item.lineTotal).toLocaleString("id-ID")}</b></div>)}
            </div>
            <p className="mt-5 border-t border-white/10 pt-4 text-right text-lg font-black">Rp {Number(data.total).toLocaleString("id-ID")}</p>
          </div>
          {data.paymentStatus === "PAID" && <section className="mt-5 rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.06] p-5">
            <h2 className="font-bold text-emerald-200">Produk digital tersedia</h2>
            {credentials.length ? credentials.map((item, index) => <div key={index} className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-xs font-bold text-slate-300">{item.productName}</p>
              <pre className="mt-3 whitespace-pre-wrap break-all text-xs text-white">{item.credential}</pre>
              <button onClick={() => navigator.clipboard.writeText(item.credential)} className="mt-3 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold">Salin akses</button>
            </div>) : <p className="mt-3 text-xs leading-6 text-slate-400">Pembayaran sudah diterima. Akses digital sedang disiapkan atau produk ini dikirim manual oleh admin.</p>}
          </section>}
        </>}
      </div>
    </div>
  </main>;
}
