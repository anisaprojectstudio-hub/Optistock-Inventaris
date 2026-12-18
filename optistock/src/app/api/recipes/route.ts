import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";

// POST = tambah/ubah bahan dalam resep, DELETE = hapus bahan dari resep
export async function POST(req: Request) {
  const g = await guard(["owner"]);
  if (!g.user) return g.res;
  const body = await req.json().catch(() => null);
  const menuId = String(body?.menuId ?? "");
  const itemId = String(body?.itemId ?? "");
  const amountUsed = Number(body?.amountUsed);
  if (!menuId || !itemId || !Number.isFinite(amountUsed) || amountUsed <= 0)
    return NextResponse.json({ error: "Bahan dan jumlah pemakaian wajib valid (> 0)" }, { status: 400 });
  try {
    const r = await prisma.recipe.upsert({
      where: { menuId_itemId: { menuId, itemId } },
      update: { amountUsed },
      create: { menuId, itemId, amountUsed },
    });
    return NextResponse.json(r);
  } catch {
    return NextResponse.json({ error: "Menu atau bahan tidak ditemukan" }, { status: 404 });
  }
}

export async function DELETE(req: Request) {
  const g = await guard(["owner"]);
  if (!g.user) return g.res;
  const body = await req.json().catch(() => null);
  await prisma.recipe.deleteMany({ where: { menuId: String(body?.menuId ?? ""), itemId: String(body?.itemId ?? "") } });
  return NextResponse.json({ ok: true });
}
