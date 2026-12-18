import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { fmtRp } from "@/lib/utils";

export const dynamic = "force-dynamic";

const RANGES = [
  { key: "1", label: "Hari ini", days: 1 },
  { key: "7", label: "7 hari", days: 7 },
  { key: "30", label: "30 hari", days: 30 },
  { key: "all", label: "Semua", days: 0 },
];

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { range } = await searchParams;
  const active = RANGES.find((r) => r.key === range) ?? RANGES[1];
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (active.days - 1));

  const trx = await prisma.transaction.findMany({ where: active.days ? { createdAt: { gte: since } } : {} });

  const byMenu = new Map<string, { qty: number; revenue: number; cost: number }>();
  for (const t of trx) {
    const row = byMenu.get(t.menuName) ?? { qty: 0, revenue: 0, cost: 0 };
    row.qty += t.qty; row.revenue += t.totalPrice; row.cost += t.totalCost;
    byMenu.set(t.menuName, row);
  }
  const rows = [...byMenu.entries()].sort((a, b) => b[1].revenue - a[1].revenue);
  const revenue = trx.reduce((s, t) => s + t.totalPrice, 0);
  const cost = trx.reduce((s, t) => s + t.totalCost, 0);
  const profit = revenue - cost;
  const margin = revenue ? (profit / revenue) * 100 : 0;

  return (
    <div className="space-y-5">
      <header>
        <h1>Laporan Laba/Rugi</h1>
        <p className="text-gray-500">Berdasarkan transaksi POS dan harga beli bahan baku saat penjualan.</p>
      </header>

      <div className="flex flex-wrap gap-2">
        {RANGES.map((r) => (
          <Link key={r.key} href={`/dashboard/reports?range=${r.key}`}
            className={r.key === active.key ? "btn-primary" : "btn-ghost"}>{r.label}</Link>
        ))}
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card label="Omzet" value={fmtRp(revenue)} />
        <Card label="HPP (Bahan Baku)" value={fmtRp(cost)} />
        <Card label="Laba Kotor" value={fmtRp(profit)} tone={profit >= 0 ? "ok" : "danger"} />
        <Card label="Margin" value={`${margin.toFixed(1)}%`} tone={profit >= 0 ? "ok" : "danger"} />
      </section>

      <div className="card hidden overflow-x-auto !p-0 md:block">
        <table className="w-full min-w-[520px] text-left">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-3 py-2.5">Menu</th>
              <th className="px-3 py-2.5 text-right">Terjual</th>
              <th className="px-3 py-2.5 text-right">Omzet</th>
              <th className="px-3 py-2.5 text-right">HPP</th>
              <th className="px-3 py-2.5 text-right">Laba</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, r]) => (
              <tr key={name} className="border-t border-gray-100">
                <td className="px-3 py-3 font-semibold">{name}</td>
                <td className="px-3 py-3 text-right">{r.qty}</td>
                <td className="px-3 py-3 text-right">{fmtRp(r.revenue)}</td>
                <td className="px-3 py-3 text-right">{fmtRp(r.cost)}</td>
                <td className={`px-3 py-3 text-right font-semibold ${r.revenue - r.cost >= 0 ? "text-emerald-600" : "text-red-600"}`}>{fmtRp(r.revenue - r.cost)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="px-3 py-8 text-center text-gray-500">Belum ada transaksi pada periode ini.</td></tr>}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {rows.map(([name, r]) => {
          const itemProfit = r.revenue - r.cost;
          return (
            <li key={name} className="card !p-3">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 break-words font-semibold">{name}</p>
                <p className={`shrink-0 text-right font-bold ${itemProfit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {fmtRp(itemProfit)}
                </p>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-gray-100 pt-3">
                <div>
                  <dt className="text-xs text-gray-500">Terjual</dt>
                  <dd className="font-semibold">{r.qty}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Omzet</dt>
                  <dd className="font-semibold">{fmtRp(r.revenue)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">HPP</dt>
                  <dd className="font-semibold">{fmtRp(r.cost)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Laba</dt>
                  <dd className={`font-semibold ${itemProfit >= 0 ? "text-emerald-600" : "text-red-600"}`}>{fmtRp(itemProfit)}</dd>
                </div>
              </dl>
            </li>
          );
        })}
        {!rows.length && <li className="card text-center text-gray-500">Belum ada transaksi pada periode ini.</li>}
      </ul>
      <p className="text-xs text-gray-500">Laba kotor = omzet − HPP bahan baku. Biaya operasional (gaji, sewa, listrik) belum termasuk.</p>
    </div>
  );
}

function Card({ label, value, tone }: { label: string; value: string; tone?: "ok" | "danger" }) {
  const color = tone === "danger" ? "text-red-600" : tone === "ok" ? "text-emerald-600" : "text-brand";
  return (
    <div className="card !p-3">
      <p className="text-xs font-semibold text-gray-500">{label}</p>
      <p className={`mt-1 text-xl font-bold ${color}`}>{value}</p>
    </div>
  );
}
