import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";
import { HttpError, sellOrder } from "@/lib/sale";

// Checkout keranjang: { items:[{menuId,qty}], orderType, note, paymentMethod }
export async function POST(req: Request) {
  const g = await guard(["owner", "kasir"]);
  if (!g.user) return g.res;
  const user = g.user;
  const body = await req.json().catch(() => null);
  const raw: unknown[] = Array.isArray(body?.items) ? body.items : [];
  const items = raw.map((r) => ({ menuId: String((r as { menuId?: unknown })?.menuId ?? ""), qty: Number((r as { qty?: unknown })?.qty) }));
  if (!items.length || items.some((i) => !i.menuId || !Number.isInteger(i.qty) || i.qty < 1))
    return NextResponse.json({ error: "Keranjang tidak valid" }, { status: 400 });
  try {
    const out = await prisma.$transaction(
      (tx) => sellOrder(tx, user, items, { orderType: body?.orderType, note: body?.note, paymentMethod: body?.paymentMethod }),
      { timeout: 20000 },
    );
    return NextResponse.json(out);
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
