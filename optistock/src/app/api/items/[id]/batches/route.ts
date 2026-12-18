import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";
import { addBatch } from "@/lib/stock";

// Terima stok baru sebagai batch tersendiri (dasar FEFO)
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(["owner", "gudang"]);
  if (!g.user) return g.res;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const quantity = Number(body?.quantity);
  const expiryDate = new Date(body?.expiryDate);
  if (!Number.isFinite(quantity) || quantity <= 0) return NextResponse.json({ error: "Jumlah harus > 0" }, { status: 400 });
  if (isNaN(expiryDate.getTime())) return NextResponse.json({ error: "Tanggal kedaluwarsa tidak valid" }, { status: 400 });
  if (!(await prisma.item.findUnique({ where: { id }, select: { id: true } })))
    return NextResponse.json({ error: "Item tidak ditemukan" }, { status: 404 });
  await prisma.$transaction((tx) => addBatch(tx, id, quantity, expiryDate));
  return NextResponse.json({ ok: true }, { status: 201 });
}
