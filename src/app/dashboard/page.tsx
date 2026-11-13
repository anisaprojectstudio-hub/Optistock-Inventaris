import Link from "next/link";
import { AlertTriangle, Banknote, Boxes, PackageMinus, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { daysUntil, fmtDate, fmtNum, fmtRp, getFlags, WARNING_DAYS } from "@/lib/utils";
import { Badge } from "@/components/Badge";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ExpiryToast } from "@/components/ExpiryToast";
import { SalesChart } from "@/components/SalesChart";
import { buildAlerts } from "@/lib/alerts";

export const dynamic = "force-dynamic";

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export default async function Dashboard() {
  const user = await requireSession();
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 6);

  const [items, trx] = await Promise.all([
    prisma.item.findMany({ orderBy: { expiryDate: "asc" } }),
    prisma.transaction.findMany({ where: { createdAt: { gte: since } } }),
  ]);

  const expiring = items.filter((i) => daysUntil(i.expiryDate) <= WARNING_DAYS);
  const low = items.filter((i) => i.quantity <= i.minStock);
  const expiredCount = expiring.filter((i) => daysUntil(i.expiryDate) < 0).length;
  const soonCount = expiring.length - expiredCount;

  const attention = buildAlerts(items);
  const todayKey = dayKey(new Date());
  const today = trx.filter((t) => dayKey(t.createdAt) === todayKey);
  const omzetToday = today.reduce((s, t) => s + t.totalPrice, 0);
  const labaToday = today.reduce((s, t) => s + t.totalPrice - t.totalCost, 0);

  const days = Array.from({ length: 7 }, (_, n) => {
    const d = new Date(since);
    d.setDate(d.getDate() + n);
    const total = trx.filter((t) => dayKey(t.createdAt) === dayKey(d)).reduce((s, t) => s + t.totalPrice, 0);
    return { label: d.toLocaleDateString("id-ID", { weekday: "short" }), total };
  });
  const maxDay = Math.max(1, ...days.map((d) => d.total));

  const topMap = new Map<string, number>();
  trx.forEach((t) => topMap.set(t.menuName, (topMap.get(t.menuName) ?? 0) + t.qty));
  const top = [...topMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

  return (
    <div className="space-y-5">
      <AutoRefresh />
      <ExpiryToast soon={soonCount} expired={expiredCount} />

      <header>
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">Optistock</p>
        <h1>Dasbor</h1>
        <p className="text-gray-500">Halo, {user.name}. Ringkasan operasional hari ini.</p>
      </header>

      {expiring.length > 0 && (
        <div
          role="alert"
          className={`flex items-start gap-3 rounded-2xl p-4 ring-1 ${
            expiredCount > 0 ? "bg-red-50 text-red-800 ring-red-200" : "bg-amber-50 text-amber-900 ring-amber-200"
          }`}
        >
          <AlertTriangle className="mt-0.5 shrink-0" size={20} />
          <div>
            <p className="font-semibold">
              {soonCount > 0 && `${soonCount} Item hampir kedaluwarsa`}
              {soonCount > 0 && expiredCount > 0 && " · "}
              {expiredCount > 0 && `${expiredCount} Item sudah kedaluwarsa`}
            </p>
            <p className="text-xs opacity-80">Segera gunakan atau buang agar tidak menjadi food waste.</p>
          </div>
        </div>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat icon={<Boxes size={18} />} label="Total Stok" value={String(items.length)} hint="jenis bahan" tone="brand" />
        <Stat icon={<AlertTriangle size={18} />} label="Kedaluwarsa H-3" value={String(expiring.length)} hint="perlu tindakan" tone={expiring.length ? "warn" : "ok"} />
        <Stat icon={<PackageMinus size={18} />} label="Stok Menipis" value={String(low.length)} hint="perlu restock" tone={low.length ? "danger" : "ok"} />
        <Stat icon={<Banknote size={18} />} label="Omzet Hari Ini" value={fmtRp(omzetToday)} hint={`${today.length} transaksi`} tone="brand" small />
        <Stat icon={<TrendingUp size={18} />} label="Laba Kotor Hari Ini" value={fmtRp(labaToday)} hint="omzet − HPP" tone="ok" small />
      </section>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3"><SalesChart /></div>
        <section className="card lg:col-span-2" aria-label="Perlu Perhatian">
          <div className="mb-3 flex items-center justify-between">
            <h2>Perlu Perhatian</h2>
            <span className="text-xs font-semibold text-brand">{attention.length} bahan</span>
          </div>
          {attention.length === 0 ? (
            <p className="py-3 text-center text-gray-500">Semua bahan aman 🎉</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {attention.map((a) => (
                <li key={a.id} className="py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{a.name}</p>
                    <span className={`text-xs font-bold ${a.level === "bahaya" ? "text-red-600" : "text-amber-600"}`}>{a.label}</span>
                  </div>
                  <p className="text-xs text-gray-500">{a.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3">Omzet 7 Hari Terakhir</h2>
          <div className="flex h-36 items-end gap-2">
            {days.map((d, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-28 w-full items-end">
                  <div className="w-full rounded-t-lg bg-brand/80" style={{ height: `${Math.max(3, (d.total / maxDay) * 100)}%` }} title={fmtRp(d.total)} />
                </div>
                <span className="text-[11px] text-gray-500">{d.label}</span>
              </div>
            ))}
          </div>
          {top.length > 0 && (
            <p className="mt-3 text-xs text-gray-500">
              Terlaris (7 hari): {top.map(([n, q]) => `${n} (${q})`).join(" · ")}
            </p>
          )}
        </section>

        <section className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2>Peringatan Kedaluwarsa</h2>
            <Link href="/dashboard/inventory" className="text-xs font-semibold text-brand">Kelola</Link>
          </div>
          <ItemList items={expiring} empty="Tidak ada bahan yang mendekati kedaluwarsa 🎉" showExpiry />
        </section>
      </div>

      <section className="card">
        <h2 className="mb-3">Stok Menipis</h2>
        <ItemList items={low} empty="Semua stok masih aman." />
      </section>
    </div>
  );
}

function Stat({ icon, label, value, hint, tone, small }: { icon: React.ReactNode; label: string; value: string; hint: string; tone: "brand" | "warn" | "danger" | "ok"; small?: boolean }) {
  const color = { brand: "text-brand", warn: "text-amber-600", danger: "text-red-600", ok: "text-emerald-600" }[tone];
  return (
    <div className="card !p-3">
      <div className={color}>{icon}</div>
      <p className={`mt-1 font-bold ${color} ${small ? "text-xl" : "text-3xl"}`}>{value}</p>
      <p className="text-xs font-semibold leading-tight text-gray-800">{label}</p>
      <p className="text-[11px] text-gray-500">{hint}</p>
    </div>
  );
}

type Row = { id: string; name: string; quantity: number; unit: string; minStock: number; expiryDate: Date };
function ItemList({ items, empty, showExpiry }: { items: Row[]; empty: string; showExpiry?: boolean }) {
  if (!items.length) return <p className="py-3 text-center text-gray-500">{empty}</p>;
  return (
    <ul className="divide-y divide-gray-100">
      {items.map((i) => (
        <li key={i.id} className="flex items-center justify-between gap-3 py-2.5">
          <div>
            <p className="font-semibold">{i.name}</p>
            <p className="text-xs text-gray-500">
              {fmtNum(i.quantity)} {i.unit}
              {showExpiry && ` · exp ${fmtDate(i.expiryDate)}`}
            </p>
          </div>
          <div className="flex flex-wrap justify-end gap-1">
            {getFlags(i).map((f) => <Badge key={f.key} flag={f} />)}
          </div>
        </li>
      ))}
    </ul>
  );
}
