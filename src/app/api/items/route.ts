import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";
import { parseItem } from "@/lib/validate";

export async function GET() {
  const g = await guard(["owner", "gudang"]);
  if (!g.user) return g.res;
  const items = await prisma.item.findMany({ orderBy: { expiryDate: "asc" } });
  // Data finansial (harga beli) hanya untuk Owner.
  return NextResponse.json(g.user.role === "owner" ? items : items.map(({ costPerUnit: _c, ...rest }) => rest));
}

export async function POST(req: Request) {
  const g = await guard(["owner", "gudang"]);
  if (!g.user) return g.res;
  const { data, error } = parseItem(await req.json().catch(() => null));
  if (!data) return NextResponse.json({ error }, { status: 400 });
  if (g.user.role !== "owner") delete data.costPerUnit;
  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.item.create({ data });
    if (data.quantity > 0)
      await tx.stockBatch.create({ data: { itemId: created.id, quantity: data.quantity, expiryDate: data.expiryDate } });
    return created;
  });
  return NextResponse.json(item, { status: 201 });
}
