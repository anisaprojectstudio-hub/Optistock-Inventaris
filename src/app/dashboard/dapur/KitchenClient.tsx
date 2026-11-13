"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, ChefHat, MessageSquare, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { useToast } from "@/components/Toast";

type Order = {
  id: string; orderNo: string; orderType: string; note: string | null; status: string;
  createdAt: string; completedAt: string | null; completedBy: string | null; cashierName: string;
  items: { id: string; menuName: string; qty: number }[];
};

const POLL_MS = 3000;

/** Kitchen Display System: antrean pesanan dari POS, diperbarui otomatis (polling 3 detik). */
export function KitchenClient() {
  const toast = useToast();
  const [pending, setPending] = useState<Order[]>([]);
  const [done, setDone] = useState<Order[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [offline, setOffline] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [now, setNow] = useState<number | null>(null);
  const seen = useRef<Set<string> | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/kitchen/orders", { cache: "no-store" });
      if (!res.ok) throw new Error();
      const json: { pending: Order[]; done: Order[] } = await res.json();
      setPending(json.pending);
      setDone(json.done);
      setOffline(false);
      setLoaded(true);
      const ids = new Set(json.pending.map((o) => o.id));
      if (seen.current) {
        const added = json.pending.filter((o) => !seen.current!.has(o.id));
        if (added.length) {
          toast(`Pesanan baru ${added.map((o) => "#" + o.orderNo).join(", ")}`, "warn");
          setFresh((f) => new Set([...f, ...added.map((o) => o.id)]));
          setTimeout(() => setFresh((f) => new Set([...f].filter((x) => !added.some((o) => o.id === x)))), 8000);
        }
      }
      seen.current = ids;
    } catch {
      setOffline(true);
    }
  }, [toast]);

  useEffect(() => {
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  async function finish(o: Order) {
    // optimistis: pindahkan dulu, kembalikan jika gagal
    setPending((p) => p.filter((x) => x.id !== o.id));
    const res = await fetch(`/api/kitchen/orders/${o.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "DONE" }),
    });
    if (!res.ok) {
      toast("Gagal menandai selesai", "error");
      return load();
    }
    toast(`Pesanan #${o.orderNo} selesai`);
    load();
  }

  const elapsed = (iso: string) => {
    if (now === null) return "";
    const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
    return m < 1 ? "baru saja" : `${m} mnt lalu`;
  };

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1>Dapur</h1>
          <p className="text-gray-500">Antrean pesanan dari kasir — muncul otomatis tanpa refresh.</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-brand">{pending.length}</p>
          <p className="text-xs text-gray-500">dalam antrean</p>
        </div>
      </header>

      {offline && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">Koneksi ke server terputus — mencoba lagi…</p>}

      {loaded && !pending.length && (
        <div className="card flex flex-col items-center gap-2 py-12 text-gray-500">
          <ChefHat size={40} className="text-brand" />
          <p className="font-semibold">Tidak ada antrean. Dapur siap! 👨‍🍳</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {pending.map((o) => (
          <article key={o.id} className={`card flex flex-col gap-3 ${fresh.has(o.id) ? "ring-2 ring-amber-400" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-2xl font-bold">#{o.orderNo}</p>
                <p className="text-xs text-gray-500">{elapsed(o.createdAt)} • {o.cashierName}</p>
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${o.orderType === "takeaway" ? "bg-violet-100 text-violet-700" : "bg-teal-100 text-teal-800"}`}>
                {o.orderType === "takeaway" ? <ShoppingBag size={14} /> : <UtensilsCrossed size={14} />}
                {o.orderType === "takeaway" ? "Takeaway" : "Dine-in"}
              </span>
            </div>
            <ul className="divide-y divide-gray-100 text-base">
              {o.items.map((it) => (
                <li key={it.id} className="flex items-center justify-between py-2">
                  <span className="font-semibold">{it.menuName}</span>
                  <span className="rounded-lg bg-gray-100 px-2.5 py-0.5 text-lg font-bold">×{it.qty}</span>
                </li>
              ))}
            </ul>
            {o.note && (
              <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
                <MessageSquare size={16} className="mt-0.5 shrink-0" /> {o.note}
              </p>
            )}
            <button className="btn-primary mt-auto w-full !min-h-[52px] text-base" onClick={() => finish(o)}>
              <CheckCircle2 size={18} /> Selesai
            </button>
          </article>
        ))}
      </div>

      {done.length > 0 && (
        <section className="card">
          <h2 className="mb-2">Selesai hari ini</h2>
          <ul className="divide-y divide-gray-100 text-sm">
            {done.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-1 py-2">
                <span className="font-semibold">#{o.orderNo} <span className="font-normal text-gray-500">— {o.items.map((i) => `${i.qty}× ${i.menuName}`).join(", ")}</span></span>
                <span className="text-xs text-gray-500">{o.completedBy}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
