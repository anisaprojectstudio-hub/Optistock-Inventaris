import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";
import { parseItem } from "@/lib/validate";
import { setSingleBatch } from "@/lib/stock";

type Ctx = { params: Promise<{ id: string }> };

// Detail bahan: batch (urut FEFO), pemakaian di resep (reverse lookup), nilai stok (hanya Owner)
export async function GET(_: Request, { params }: Ctx) {
  const g = await guard(["owner", "gudang"]);
  if (!g.user) return g.res;
  const { id } = await params;
  const item = await prisma.item.findUnique({
    where: { id },
    include: {
      batches: { where: { quantity: { gt: 0 } }, orderBy: { expiryDate: "asc" } },
      recipes: { include: { menu: { select: { name: true } } } },
    },
  });
  if (!item) return NextResponse.json({ error: "Item tidak ditemukan" }, { status: 404 });
  const isOwner = g.user.role === "owner";
  const { batches, recipes, costPerUnit, ...base } = item;
  return NextResponse.json({
    item: isOwner ? { ...base, costPerUnit } : base,
    batches: batches.map((b) => ({ id: b.id, quantity: b.quantity, expiryDate: b.expiryDate })),
    recipes: recipes.map((r) => ({ menuName: r.menu.name, amountUsed: r.amountUsed })),
    stockValue: isOwner ? item.quantity * costPerUnit : null, // stok tersedia × harga beli per satuan
  });
}

export async function PUT(req: Request, { params }: Ctx) {
  const g = await guard(["owner", "gudang"]);
  if (!g.user) return g.res;
  const { id } = await params;
  const { data, error } = parseItem(await req.json().catch(() => null));
  if (!data) return NextResponse.json({ error }, { status: 400 });
  if (g.user.role !== "owner") delete data.costPerUnit; // gudang tidak boleh mengubah data finansial
  const item = await prisma.$transaction(async (tx) => {
    const cur = await tx.item.findUnique({ where: { id } });
    if (!cur) return null;
    const stockChanged =
      Math.abs(cur.quantity - data.quantity) > 1e-9 ||
      Math.abs(cur.expiryDate.getTime() - data.expiryDate.getTime()) > 12 * 3600_000;
    const updated = await tx.item.update({ where: { id }, data });
    if (stockChanged) await setSingleBatch(tx, id, data.quantity, data.expiryDate);
    return updated;
  });
  if (!item) return NextResponse.json({ error: "Item tidak ditemukan" }, { status: 404 });
  return NextResponse.json(item);
}

export async function DELETE(_: Request, { params }: Ctx) {
  const g = await guard(["owner", "gudang"]);
  if (!g.user) return g.res;
  const { id } = await params;
  try {
    await prisma.item.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Item tidak ditemukan" }, { status: 404 });
  }
}
