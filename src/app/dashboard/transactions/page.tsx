import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { fmtRp } from "@/lib/utils";
import { AutoRefresh } from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

const when = (d: Date) => d.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function TransactionsPage() {
  const user = await requireSession();
  const isOwner = user.role === "owner";
  const trx = await prisma.transaction.findMany({
    where: isOwner ? {} : { userId: user.id }, // Kasir hanya melihat transaksinya sendiri
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { order: { select: { orderNo: true, orderType: true, note: true } } },
  });
  const total = trx.reduce((s, t) => s + t.totalPrice, 0);
  const typeLabel = (t?: string) => (t === "takeaway" ? "Takeaway" : t ? "Dine-in" : "—");

  return (
    <div className="space-y-4">
      <AutoRefresh />
      <header className="flex items-end justify-between">
        <div>
          <h1>Riwayat Transaksi</h1>
          <p className="text-gray-500">{isOwner ? "Semua kasir" : "Transaksi Anda"} · {trx.length} terakhir</p>
        </div>
        <p className="text-right text-sm font-semibold text-brand">{fmtRp(total)}</p>
      </header>

      {/* Tablet/desktop: tabel */}
      <div className="card hidden overflow-x-auto !p-0 md:block">
        <table className="w-full min-w-[560px] text-left">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-3 py-2.5">Waktu</th>
              <th className="px-3 py-2.5">Pesanan</th>
              <th className="px-3 py-2.5">Menu</th>
              <th className="px-3 py-2.5 text-right">Qty</th>
              <th className="px-3 py-2.5 text-right">Total</th>
              {isOwner && <th className="px-3 py-2.5">Kasir</th>}
            </tr>
          </thead>
          <tbody>
            {trx.map((t) => (
              <tr key={t.id} className="border-t border-gray-100">
                <td className="px-3 py-3 text-gray-500">{when(t.createdAt)}</td>
                <td className="px-3 py-3 text-xs">{t.order ? `#${t.order.orderNo} • ${typeLabel(t.order.orderType)}` : "—"}</td>
                <td className="px-3 py-3 font-semibold">{t.menuName}{t.order?.note && <span className="block text-xs font-normal text-gray-500">“{t.order.note}”</span>}</td>
                <td className="px-3 py-3 text-right">{t.qty}</td>
                <td className="px-3 py-3 text-right">{fmtRp(t.totalPrice)}</td>
                {isOwner && <td className="px-3 py-3">{t.cashierName}</td>}
              </tr>
            ))}
            {!trx.length && <tr><td colSpan={6} className="px-3 py-8 text-center text-gray-500">Belum ada transaksi.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Mobile: kartu */}
      <ul className="space-y-3 md:hidden">
        {trx.map((t) => (
          <li key={t.id} className="card !p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold">{t.qty} × {t.menuName}</p>
                <p className="text-xs text-gray-500">{when(t.createdAt)}{t.order ? ` • #${t.order.orderNo} • ${typeLabel(t.order.orderType)}` : ""}</p>
                {isOwner && <p className="text-xs text-gray-500">Kasir: {t.cashierName}</p>}
                {t.order?.note && <p className="text-xs text-gray-500">“{t.order.note}”</p>}
              </div>
              <p className="font-bold text-brand">{fmtRp(t.totalPrice)}</p>
            </div>
          </li>
        ))}
        {!trx.length && <li className="card text-center text-gray-500">Belum ada transaksi.</li>}
      </ul>
    </div>
  );
}
