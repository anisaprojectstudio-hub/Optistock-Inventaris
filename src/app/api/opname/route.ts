import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";
import { adjustTo } from "@/lib/stock";

export async function POST(req: Request) {
  const g = await guard(["owner", "gudang", "dapur"]);
  if (!g.user) return g.res;
  const user = g.user;

  const body = await req.json().catch(() => null);
  const counts: { itemId: string; actual: number }[] = Array.isArray(body?.counts) ? body.counts : [];
  const note = String(body?.note ?? "").trim().slice(0, 300) || null;
  const location = String(body?.location ?? "").trim().slice(0, 80) || "Gudang utama";
  if (!counts.length || counts.some((c) => !c.itemId || !Number.isFinite(Number(c.actual)) || Number(c.actual) < 0))
    return NextResponse.json({ error: "Data opname tidak valid" }, { status: 400 });

  const current = await prisma.item.findMany({ where: { id: { in: counts.map((c) => c.itemId) } } });
  const changes = counts
    .map((c) => ({ actual: Number(c.actual), item: current.find((i) => i.id === c.itemId) }))
    .filter((x): x is { actual: number; item: (typeof current)[number] } => !!x.item && Math.abs(x.item.quantity - x.actual) > 1e-9);

  await prisma.$transaction(
    async (tx) => {
      for (const { actual, item } of changes) {
        await adjustTo(tx, item.id, item.quantity, actual);
        await tx.opnameLog.create({
          data: { itemId: item.id, itemName: item.name, systemStock: item.quantity, actualStock: actual, userId: user.id, staffName: user.name, note },
        });
        await tx.stockAdjustment.create({
          data: {
            itemId: item.id, itemName: item.name, unit: item.unit, systemStock: item.quantity, actualStock: actual,
            difference: actual - item.quantity, location, note, staffName: user.name, userId: user.id,
          },
        });
      }
    },
    { timeout: 20000 },
  );
  return NextResponse.json({
    ok: true,
    changed: changes.length,
    diffs: changes.map(({ actual, item }) => ({ name: item.name, before: item.quantity, after: actual, unit: item.unit })),
  });
}
