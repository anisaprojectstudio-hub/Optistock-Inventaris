import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { fmtNum } from "@/lib/utils";
import { OpnameClient } from "./OpnameClient";

export const dynamic = "force-dynamic";

const when = (d: Date) => d.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const sign = (n: number) => (Math.abs(n) < 1e-9 ? "0" : `${n > 0 ? "+" : "−"}${fmtNum(Math.abs(n))}`);
const tone = (n: number) => (Math.abs(n) < 1e-9 ? "text-gray-400" : n < 0 ? "text-red-600" : "text-emerald-600");

export default async function OpnamePage() {
  const user = await requireSession();
  const [items, logs] = await Promise.all([
    prisma.item.findMany({ orderBy: { name: "asc" } }),
    prisma.stockAdjustment.findMany({ orderBy: { createdAt: "desc" }, take: 15 }),
  ]);
  return (
    <div className="space-y-6">
      <OpnameClient officer={user.name} items={items.map((i) => ({ id: i.id, name: i.name, unit: i.unit, quantity: i.quantity }))} />

      <section className="space-y-3">
        <h2>Riwayat Penyesuaian Stok</h2>

        {/* Tablet/desktop: tabel */}
        <div className="card hidden overflow-x-auto !p-0 md:block">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2.5">Waktu</th><th className="px-3 py-2.5">Bahan</th>
                <th className="px-3 py-2.5 text-right">Sistem</th><th className="px-3 py-2.5 text-right">Aktual</th>
                <th className="px-3 py-2.5 text-right">Selisih</th><th className="px-3 py-2.5">Petugas / Lokasi</th>
                <th className="px-3 py-2.5">Catatan</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-t border-gray-100">
                  <td className="px-3 py-3 text-gray-500">{when(l.createdAt)}</td>
                  <td className="px-3 py-3 font-semibold">{l.itemName}</td>
                  <td className="px-3 py-3 text-right">{fmtNum(l.systemStock)} {l.unit}</td>
                  <td className="px-3 py-3 text-right">{fmtNum(l.actualStock)} {l.unit}</td>
                  <td className={`px-3 py-3 text-right font-bold ${tone(l.difference)}`}>{sign(l.difference)} {l.unit}</td>
                  <td className="px-3 py-3">{l.staffName}<span className="block text-xs text-gray-500">{l.location}</span></td>
                  <td className="px-3 py-3 text-gray-600">{l.note ?? "—"}</td>
                </tr>
              ))}
              {!logs.length && <tr><td colSpan={7} className="px-3 py-8 text-center text-gray-500">Belum ada riwayat.</td></tr>}
            </tbody>
          </table>
        </div>

        {/* Mobile: kartu */}
        <ul className="space-y-3 md:hidden">
          {logs.map((l) => (
            <li key={l.id} className="card !p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{l.itemName}</p>
                  <p className="text-xs text-gray-500">{when(l.createdAt)} • {l.staffName} • {l.location}</p>
                </div>
                <p className={`text-lg font-bold ${tone(l.difference)}`}>{sign(l.difference)} {l.unit}</p>
              </div>
              <p className="mt-1 text-xs text-gray-500">{fmtNum(l.systemStock)} → {fmtNum(l.actualStock)} {l.unit}{l.note ? ` • ${l.note}` : ""}</p>
            </li>
          ))}
          {!logs.length && <li className="card text-center text-gray-500">Belum ada riwayat.</li>}
        </ul>
      </section>
    </div>
  );
}
