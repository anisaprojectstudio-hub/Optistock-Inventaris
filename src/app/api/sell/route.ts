import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";
import { HttpError, sellOrder } from "@/lib/sale";

// Jual cepat 1 menu (tetap dipertahankan). Pesanan otomatis masuk ke antrean Dapur.
export async function POST(req: Request) {
  const g = await guard(["owner", "kasir"]);
  if (!g.user) return g.res;
  const user = g.user;
  const body = await req.json().catch(() => null);
  const menuId = String(body?.menuId ?? "");
  const qty = Number(body?.qty ?? 1);
  if (!menuId || !Number.isInteger(qty) || qty < 1)
    return NextResponse.json({ error: "Permintaan tidak valid" }, { status: 400 });
  try {
    const out = await prisma.$transaction((tx) => sellOrder(tx, user, [{ menuId, qty }], { orderType: body?.orderType, note: body?.note }), { timeout: 20000 });
    return NextResponse.json({ ...out, menu: out.lines[0].name });
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
