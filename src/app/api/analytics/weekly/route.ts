import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";

// Agregat 7 hari terakhir: pendapatan vs nilai stok terpakai (HPP bahan baku yang keluar)
export async function GET() {
  const g = await guard(["owner"]);
  if (!g.user) return g.res;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  const trx = await prisma.transaction.findMany({ where: { createdAt: { gte: start } } });

  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const data = Array.from({ length: 7 }, (_, n) => {
    const d = new Date(start);
    d.setDate(d.getDate() + n);
    const rows = trx.filter((t) => key(t.createdAt) === key(d));
    return {
      date: d.toISOString(),
      label: d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" }),
      revenue: rows.reduce((s, t) => s + t.totalPrice, 0),
      stockUsed: Math.round(rows.reduce((s, t) => s + t.totalCost, 0)),
      orders: rows.length,
    };
  });
  return NextResponse.json({ data });
}
