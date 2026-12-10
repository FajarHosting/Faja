"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  Search, ShoppingBag, Menu, X, ArrowRight, ShieldCheck,
  Zap, Headset, ChevronRight, Gamepad2, Brain, Palette, Clapperboard,
  QrCode, Copy, Check
} from "lucide-react";

type Product = {
  id: number;
  name: string;
  category: string;
  description: string;
  price: number;
  stock: number;
  icon: typeof Brain;
};

const products: Product[] = [
  { id: 1, name: "Streaming Premium", category: "Streaming", description: "Akses hiburan digital premium.", price: 25000, stock: 12, icon: Clapperboard },
  { id: 2, name: "AI & Productivity Premium", category: "AI & Productivity", description: "Akses alat produktivitas digital.", price: 35000, stock: 8, icon: Brain },
  { id: 3, name: "Design Premium", category: "Design", description: "Akses fitur desain premium.", price: 15000, stock: 20, icon: Palette },
  { id: 4, name: "Gaming Premium", category: "Gaming", description: "Produk dan akses digital gaming.", price: 45000, stock: 5, icon: Gamepad2 }
];

const categories = ["Semua", "Streaming", "AI & Productivity", "Design", "Gaming"];
const money = (amount: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0
  }).format(amount);

export default function Home() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");
  const [cart, setCart] = useState<number[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(
    () => products.filter((p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) &&
      (category === "Semua" || p.category === category)
    ),
    [search, category]
  );

  const total = cart.reduce((sum, id) => {
    const product = products.find((p) => p.id === id);
    return sum + (product?.price ?? 0);
  }, 0);

  async function copyTotal() {
    await navigator.clipboard.writeText(String(total));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="min-h-screen bg-[#080d19] text-white">
      <nav className="sticky top-0 z-50 border-b border-white/10 bg-[#080d19]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <a href="#" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 font-black">F</div>
            <div>
              <h1 className="text-lg font-black tracking-wider">FAJAR<span className="text-blue-500"> STORE</span></h1>
              <p className="text-[9px] tracking-[3px] text-slate-500">DIGITAL PREMIUM STORE</p>
            </div>
          </a>
          <div className="hidden items-center gap-7 text-sm text-slate-400 md:flex">
            <a href="#" className="text-white">Home</a>
            <a href="#products" className="hover:text-blue-400">Produk Digital</a>
            <a href="#payment" className="hover:text-blue-400">Pembayaran QRIS</a>
            <a href="#footer" className="hover:text-blue-400">Bantuan</a>
          </div>
          <div className="flex items-center gap-3">
            <a href="#cart" className="relative rounded-xl border border-white/10 p-3 hover:bg-white/5" aria-label="Keranjang">
              <ShoppingBag size={19} />
              {cart.length > 0 && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-xs">{cart.length}</span>}
            </a>
            <button onClick={() => setMenuOpen(!menuOpen)} className="rounded-xl border border-white/10 p-3 md:hidden" aria-label="Menu">
              {menuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
            <a href="#products" className="hidden rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500 sm:block">Lihat Produk</a>
          </div>
        </div>
        {menuOpen && <div className="border-t border-white/10 bg-[#0c1425] p-5 md:hidden">
          {[["Home", "#"], ["Produk Digital", "#products"], ["Pembayaran QRIS", "#payment"], ["Bantuan", "#footer"]].map(([label, href]) =>
            <a key={label} href={href} onClick={() => setMenuOpen(false)} className="block border-b border-white/5 py-4 text-sm text-slate-300">{label}</a>
          )}
        </div>}
      </nav>

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-20 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 lg:grid-cols-2 lg:px-8 lg:py-28">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-xs text-blue-300">
              <ShieldCheck size={14} /> TOKO AKUN & PRODUK DIGITAL
            </div>
            <h2 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-7xl">
              Premium Digital.<span className="block text-blue-500">Made Simple.</span>
            </h2>
            <p className="mt-6 max-w-lg text-base leading-8 text-slate-400">
              Temukan akun premium dan akses digital pilihan. Pembayaran praktis menggunakan QRIS, dengan status pesanan yang dapat dipantau.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <a href="#products" className="flex items-center gap-3 rounded-xl bg-blue-600 px-6 py-4 text-sm font-bold hover:bg-blue-500">Jelajahi Produk <ArrowRight size={18} /></a>
              <a href="#payment" className="rounded-xl border border-white/10 px-6 py-4 text-sm font-semibold hover:bg-white/5">Cara Bayar QRIS</a>
            </div>
            <div className="mt-12 flex flex-wrap gap-8">
              <div><p className="text-2xl font-black">Digital</p><p className="mt-1 text-xs text-slate-500">Produk & akun premium</p></div>
              <div><p className="text-2xl font-black">QRIS</p><p className="mt-1 text-xs text-slate-500">Pembayaran praktis</p></div>
              <div><p className="text-2xl font-black">Online</p><p className="mt-1 text-xs text-slate-500">Pemesanan kapan saja</p></div>
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#172747] to-[#101827] p-7 shadow-2xl shadow-blue-950/40 sm:p-10">
            <div className="mb-8 flex items-center justify-between">
              <div><p className="text-xs text-slate-400">FAJAR STORE</p><p className="mt-1 text-xl font-bold">Digital Categories</p></div>
              <div className="rounded-xl bg-blue-500/20 p-3 text-blue-400"><ShoppingBag size={24} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {products.map((p) => {
                const Icon = p.icon;
                return <div key={p.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <div className="mb-6 inline-flex rounded-xl bg-blue-500/15 p-3 text-blue-400"><Icon size={24} /></div>
                  <p className="text-sm font-bold">{p.category}</p><p className="mt-1 text-xs text-slate-500">Digital access</p>
                </div>;
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-white/10 bg-[#0c1422]">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-3 lg:px-8">
          {[
            { icon: ShieldCheck, title: "Transaksi Terarah", desc: "Instruksi pembayaran dan status pesanan yang jelas." },
            { icon: Zap, title: "Pengiriman Digital", desc: "Produk dikirim secara digital setelah pembayaran diverifikasi." },
            { icon: Headset, title: "Bantuan Pelanggan", desc: "Hubungi toko jika membutuhkan bantuan pesanan." }
          ].map((item) => {
            const Icon = item.icon;
            return <div key={item.title} className="flex gap-4">
              <div className="h-fit rounded-xl bg-blue-500/10 p-3 text-blue-400"><Icon size={23} /></div>
              <div><h3 className="font-bold">{item.title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{item.desc}</p></div>
            </div>;
          })}
        </div>
      </section>

      <section id="products" className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-xs font-bold tracking-[3px] text-blue-400">KATALOG DIGITAL</p><h2 className="mt-3 text-3xl font-black sm:text-4xl">Akun & Produk Premium</h2><p className="mt-3 text-sm text-slate-500">Pilih akses digital sesuai kebutuhanmu.</p></div>
          <span className="text-sm text-slate-500">{filtered.length} Produk</span>
        </div>
        <div className="mt-10 flex items-center gap-3 rounded-xl border border-white/10 bg-[#101827] px-4">
          <Search size={19} className="text-slate-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari akun atau produk digital..." className="w-full bg-transparent py-4 text-sm outline-none placeholder:text-slate-600" />
        </div>
        <div className="mt-6 flex gap-2 overflow-x-auto pb-3">
          {categories.map((c) => <button key={c} onClick={() => setCategory(c)} className={`shrink-0 rounded-full px-5 py-3 text-xs font-semibold ${category === c ? "bg-blue-600 text-white" : "border border-white/10 bg-[#101827] text-slate-400 hover:text-white"}`}>{c}</button>)}
        </div>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((p) => {
            const Icon = p.icon;
            return <article key={p.id} className="group rounded-2xl border border-white/10 bg-[#101827] p-5 transition hover:-translate-y-1 hover:border-blue-500/40">
              <div className="flex aspect-[16/10] items-center justify-center rounded-xl bg-gradient-to-br from-[#172c4e] to-[#121a2b]"><Icon size={48} className="text-blue-400 group-hover:scale-110" /></div>
              <p className="mt-5 text-xs text-blue-400">{p.category}</p><h3 className="mt-2 font-bold">{p.name}</h3><p className="mt-2 min-h-10 text-xs leading-5 text-slate-500">{p.description}</p>
              <p className="mt-2 text-xs text-slate-500">{p.stock} unit contoh tersedia</p>
              <div className="mt-6 flex items-center justify-between gap-2">
                <p className="text-base font-black">{money(p.price)}</p>
                <button onClick={() => setCart((old) => [...old, p.id])} className="rounded-xl bg-blue-600 p-3 hover:bg-blue-500" aria-label={`Tambah ${p.name} ke keranjang`}><ShoppingBag size={17} /></button>
              </div>
            </article>;
          })}
        </div>
        {filtered.length === 0 && <div className="py-20 text-center text-slate-500">Produk tidak ditemukan.</div>}
        <div className="mt-10 text-center"><button onClick={() => { setSearch(""); setCategory("Semua"); }} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-6 py-3 text-sm text-slate-300 hover:bg-white/5">Reset Filter <ChevronRight size={16} /></button></div>
      </section>

      <section id="cart" className="mx-auto max-w-7xl px-5 pb-16 lg:px-8">
        <div className="rounded-3xl border border-white/10 bg-[#101827] p-6 sm:p-8">
          <div className="flex items-center gap-3"><ShoppingBag className="text-blue-400" /><h2 className="text-2xl font-black">Keranjang</h2></div>
          {cart.length === 0 ? <p className="mt-4 text-sm text-slate-500">Belum ada produk di keranjang.</p> : <>
            <div className="mt-5 space-y-3">
              {cart.map((id, index) => {
                const p = products.find((item) => item.id === id);
                return p ? <div key={`${id}-${index}`} className="flex items-center justify-between gap-3 border-b border-white/5 py-3 text-sm">
                  <span>{p.name}</span><span>{money(p.price)}</span>
                  <button onClick={() => setCart((old) => old.filter((_, i) => i !== index))} className="text-xs text-red-300">Hapus</button>
                </div> : null;
              })}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <div><p className="text-xs text-slate-500">Total sementara</p><p className="mt-1 text-2xl font-black">{money(total)}</p></div>
              <a href="#payment" className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold hover:bg-blue-500">Lihat Pembayaran QRIS</a>
            </div>
          </>}
        </div>
      </section>

      <section id="payment" className="mx-auto max-w-7xl px-5 pb-20 lg:px-8">
        <div className="grid gap-8 overflow-hidden rounded-3xl border border-white/10 bg-[#101827] p-6 sm:p-9 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold tracking-[3px] text-blue-400">METODE PEMBAYARAN</p>
            <h2 className="mt-3 text-3xl font-black">Bayar dengan QRIS</h2>
            <p className="mt-4 text-sm leading-7 text-slate-400">Scan QRIS FAJAR STORE menggunakan aplikasi pembayaran yang mendukung QRIS. Pastikan nama merchant yang tampil adalah FAJAR STORE sebelum menyelesaikan pembayaran.</p>
            <div className="mt-7 space-y-4 text-sm text-slate-300">
              <p><strong>1.</strong> Pilih produk dan periksa total pesanan.</p>
              <p><strong>2.</strong> Scan QRIS menggunakan aplikasi pembayaran.</p>
              <p><strong>3.</strong> Masukkan nominal sesuai total tagihan apabila aplikasi meminta nominal.</p>
              <p><strong>4.</strong> Periksa nama merchant dan nominal sebelum membayar.</p>
              <p><strong>5.</strong> Simpan bukti pembayaran untuk proses verifikasi pesanan.</p>
            </div>
            {cart.length > 0 && <div className="mt-7 rounded-2xl border border-blue-500/20 bg-blue-500/10 p-5">
              <p className="text-xs text-blue-200">Total keranjang saat ini</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <p className="text-2xl font-black">{money(total)}</p>
                <button onClick={copyTotal} className="inline-flex items-center gap-2 rounded-lg border border-blue-400/30 px-3 py-2 text-xs font-semibold text-blue-200">
                  {copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Tersalin" : "Salin nominal"}
                </button>
              </div>
            </div>}
            <p className="mt-6 text-xs leading-6 text-amber-200/80">Catatan: QRIS pada paket ini ditampilkan sebagai informasi pembayaran. Pembuatan order, upload bukti, dan verifikasi pembayaran otomatis belum terhubung ke backend.</p>
          </div>
          <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-4 sm:p-6">
            <div className="mb-4 text-center text-black">
              <p className="text-lg font-black">FAJAR STORE</p>
              <p className="text-xs text-neutral-600">QRIS • Pembayaran Nasional</p>
            </div>
            <Image src="/qris-fajar-store.jpg" alt="QRIS pembayaran FAJAR STORE" width={600} height={900} className="h-auto max-h-[680px] w-auto max-w-full object-contain" priority />
            <p className="mt-3 text-center text-xs text-neutral-600">Pastikan merchant FAJAR STORE sebelum membayar.</p>
          </div>
        </div>
      </section>

      <footer id="footer" className="border-t border-white/10 bg-[#060a13]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-5 py-12 sm:flex-row lg:px-8">
          <div><h2 className="text-xl font-black">FAJAR<span className="text-blue-500"> STORE</span></h2><p className="mt-3 max-w-xs text-xs leading-6 text-slate-500">Toko akun dan produk digital premium.</p></div>
          <div className="text-xs text-slate-500"><p>© {new Date().getFullYear()} FAJAR STORE.</p><p className="mt-2">Tidak menjual atau mengirim produk fisik.</p></div>
        </div>
      </footer>
    </main>
  );
}
