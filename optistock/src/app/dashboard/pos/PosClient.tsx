"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, ChevronUp, Coffee, Minus, Plus, Printer, ShoppingCart, Zap } from "lucide-react";
import { useToast } from "@/components/Toast";
import { fmtNum, fmtRp } from "@/lib/utils";

type Menu = {
  id: string; name: string; price: number; maxPortions: number;
  recipes: { itemName: string; unit: string; amountUsed: number; stock: number }[];
};
type Receipt = {
  orderNo: string; orderType: string; paymentMethod: string; note: string | null; total: number;
  createdAt: string; cashier: string; lines: { name: string; qty: number; total: number }[];
};

export function PosClient({ menus }: { menus: Menu[] }) {
  const router = useRouter();
  const toast = useToast();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orderType, setOrderType] = useState<"dine-in" | "takeaway">("dine-in");
  const [note, setNote] = useState("");
  const [payment, setPayment] = useState("QRIS");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState(false); // bottom sheet (mobile / iPad portrait)
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const touchY = useRef<number | null>(null);

  const lines = menus.filter((m) => cart[m.id]).map((m) => ({ menu: m, qty: cart[m.id] }));
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.menu.price, 0);

  function change(m: Menu, delta: number) {
    const next = (cart[m.id] ?? 0) + delta;
    if (next > m.maxPortions) return toast(`Stok ${m.name} hanya cukup untuk ${m.maxPortions} porsi`, "error");
    setCart((c) => {
      const copy = { ...c };
      if (next <= 0) delete copy[m.id];
      else copy[m.id] = next;
      return copy;
    });
  }

  async function checkout() {
    setBusy("checkout");
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: lines.map((l) => ({ menuId: l.menu.id, qty: l.qty })), orderType, note, paymentMethod: payment }),
    });
    const json = await res.json();
    setBusy(null);
    if (!res.ok) return toast(json.error ?? "Gagal memproses pesanan", "error");
    setReceipt(json);
    setCart({}); setNote(""); setOpen(false);
    router.refresh();
  }

  // Jual cepat 1 porsi (fungsi lama tetap ada)
  async function quickSell(m: Menu) {
    setBusy(m.id);
    const res = await fetch("/api/sell", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ menuId: m.id, qty: 1 }) });
    const json = await res.json();
    setBusy(null);
    if (!res.ok) return toast(json.error ?? "Gagal menjual", "error");
    const used = (json.deducted as { name: string; amount: number; unit: string }[]).map((d) => `${d.name} −${fmtNum(d.amount)} ${d.unit}`).join(", ");
    toast(`1 ${m.name} terjual (${json.orderNo}) → ${used}`);
    router.refresh();
  }

  const shown = menus.filter((m) => m.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)] lg:items-start lg:gap-6">
      {/* ===== Daftar menu (60%) ===== */}
      <section className="min-w-0 space-y-4 pb-28 lg:pb-0">
        <header>
          <h1>Kasir (POS)</h1>
          <p className="text-gray-500">Tambah ke keranjang lalu bayar — stok terpotong otomatis (FEFO) dan pesanan masuk ke Dapur.</p>
        </header>
        <input className="input" placeholder="Cari nama menu…" value={q} onChange={(e) => setQ(e.target.value)} />

        <div className="grid grid-cols-2 gap-3">
          {shown.map((m) => {
            const inCart = cart[m.id] ?? 0;
            const habis = m.maxPortions < 1;
            return (
              <div key={m.id} className={`card flex min-w-0 flex-col !p-3 ${inCart ? "ring-2 ring-brand" : ""} ${habis ? "opacity-60" : ""}`}>
                <div className="flex items-start gap-2">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-light text-brand"><Coffee size={20} /></div>
                  <div className="min-w-0">
                    <h2 className="truncate text-base">{m.name}</h2>
                    <p className="font-semibold text-brand">{fmtRp(m.price)}</p>
                  </div>
                </div>
                <p className={`mt-2 text-xs font-semibold ${habis ? "text-red-600" : m.maxPortions < 5 ? "text-amber-600" : "text-gray-500"}`}>
                  {habis ? "Stok bahan tidak cukup" : `Cukup untuk ±${m.maxPortions} porsi`}
                </p>
                <details className="mt-1 text-xs text-gray-500">
                  <summary className="cursor-pointer">Resep</summary>
                  <ul className="mt-1 space-y-0.5">
                    {m.recipes.map((r) => <li key={r.itemName}>{r.itemName}: {fmtNum(r.amountUsed)} {r.unit}</li>)}
                  </ul>
                </details>
                <div className="mt-3 flex gap-2">
                  <button className="btn-primary flex-1" disabled={habis} onClick={() => change(m, 1)}>
                    {inCart ? <Check size={16} /> : <Plus size={16} />} {inCart ? `${inCart}` : "Tambah"}
                  </button>
                  <button aria-label={`Jual cepat ${m.name}`} title="Jual cepat 1 porsi" className="btn-ghost !px-3" disabled={habis || busy === m.id} onClick={() => quickSell(m)}>
                    <Zap size={16} />
                  </button>
                </div>
              </div>
            );
          })}
          {!shown.length && <p className="card col-span-2 text-center text-gray-500">Menu tidak ditemukan.</p>}
        </div>
      </section>

      {/* ===== Keranjang: panel 40% (≥lg) / bottom sheet swipeable (<lg) ===== */}
      <aside
        className={`${count ? "" : "hidden lg:block"} fixed inset-x-0 bottom-[57px] z-30 lg:sticky lg:top-6 lg:bottom-auto lg:z-auto`}
        onTouchStart={(e) => (touchY.current = e.touches[0].clientY)}
        onTouchEnd={(e) => {
          if (touchY.current === null) return;
          const dy = e.changedTouches[0].clientY - touchY.current;
          if (dy < -40) setOpen(true);
          if (dy > 40) setOpen(false);
          touchY.current = null;
        }}
      >
        <div className="card rounded-b-none !p-3 shadow-2xl lg:rounded-2xl lg:!p-4 lg:shadow-sm">
          <button className="mx-auto mb-2 flex w-full items-center justify-center text-gray-400 lg:hidden" aria-label={open ? "Tutup keranjang" : "Buka keranjang"} onClick={() => setOpen((v) => !v)}>
            <span className="mr-2 h-1 w-10 rounded-full bg-gray-300" />
            {open ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
          </button>

          <div className="flex items-center justify-between">
            <h2>Pesanan</h2>
            <span className="text-xs text-gray-500">{count} item</span>
          </div>

          <div className={`${open ? "block" : "hidden"} lg:block`}>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(["dine-in", "takeaway"] as const).map((t) => (
                <button key={t} type="button" aria-pressed={orderType === t} onClick={() => setOrderType(t)}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold ${orderType === t ? "bg-brand text-white" : "bg-white text-gray-700 ring-1 ring-gray-300"}`}>
                  {t === "dine-in" ? "Dine-in" : "Takeaway"}
                </button>
              ))}
            </div>

            <ul className="mt-3 max-h-[28vh] divide-y divide-gray-100 overflow-y-auto lg:max-h-none">
              {lines.map(({ menu, qty }) => (
                <li key={menu.id} className="flex items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{menu.name}</p>
                    <p className="text-xs text-gray-500">{fmtRp(menu.price)} / item</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button aria-label={`Kurangi ${menu.name}`} className="icon-btn ring-1 ring-gray-300" onClick={() => change(menu, -1)}><Minus size={16} /></button>
                    <span className="w-6 text-center font-semibold">{qty}</span>
                    <button aria-label={`Tambah ${menu.name}`} className="icon-btn ring-1 ring-gray-300" onClick={() => change(menu, 1)}><Plus size={16} /></button>
                  </div>
                </li>
              ))}
              {!lines.length && <li className="py-6 text-center text-gray-500">Keranjang kosong</li>}
            </ul>

            <label className="mt-3 block space-y-1">
              <span className="text-xs font-semibold text-gray-600">Catatan pesanan</span>
              <textarea rows={2} maxLength={200} className="input" placeholder="Contoh: kopi tanpa es" value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <label className="mt-3 flex items-center justify-between gap-3 text-sm">
              <span className="text-gray-600">Metode pembayaran</span>
              <select className="input !w-auto" value={payment} onChange={(e) => setPayment(e.target.value)}>
                <option>QRIS</option><option>Tunai</option><option>Debit</option>
              </select>
            </label>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-gray-600">Total pembayaran</span>
            <span className="text-xl font-bold text-brand">{fmtRp(total)}</span>
          </div>
          <button className="btn-primary mt-3 w-full !min-h-[52px] text-base" disabled={!count || busy === "checkout"} onClick={checkout}>
            <ShoppingCart size={18} /> {busy === "checkout" ? "Memproses…" : <>Bayar • {fmtRp(total)}</>}
          </button>
        </div>
      </aside>

      {/* ===== Struk ===== */}
      {receipt && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center md:p-4" onClick={() => setReceipt(null)}>
          <div className="receipt max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-t-2xl bg-white p-5 md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 text-center">
              <div className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-full bg-emerald-100 text-emerald-600"><Check /></div>
              <h2>Pembayaran diterima</h2>
              <p className="text-xs text-gray-500">#{receipt.orderNo} • {new Date(receipt.createdAt).toLocaleString("id-ID")} • {receipt.orderType === "takeaway" ? "Takeaway" : "Dine-in"}</p>
            </div>
            <ul className="space-y-1 rounded-xl bg-gray-50 p-3 text-sm">
              {receipt.lines.map((l) => <li key={l.name} className="flex justify-between"><span>{l.qty} × {l.name}</span><span>{fmtRp(l.total)}</span></li>)}
              <li className="flex justify-between border-t border-gray-200 pt-2 font-semibold"><span>Total dibayar</span><span className="text-brand">{fmtRp(receipt.total)}</span></li>
              <li className="flex justify-between text-gray-500"><span>Metode</span><span>{receipt.paymentMethod}</span></li>
              <li className="flex justify-between text-gray-500"><span>Kasir</span><span>{receipt.cashier}</span></li>
              {receipt.note && <li className="text-gray-500">Catatan: {receipt.note}</li>}
            </ul>
            <p className="mt-2 text-xs text-emerald-700">Stok bahan diperbarui dan pesanan sudah dikirim ke Dapur.</p>
            <div className="mt-4 space-y-2">
              <button className="btn-primary w-full" onClick={() => setReceipt(null)}><Plus size={16} /> Pesanan Baru</button>
              <button className="btn-ghost w-full" onClick={() => window.print()}><Printer size={16} /> Cetak Struk</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
