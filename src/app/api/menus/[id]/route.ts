import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  const g = await guard(["owner"]);
  if (!g.user) return g.res;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const price = Number(body?.price);
  if (!name || !Number.isFinite(price) || price < 0)
    return NextResponse.json({ error: "Nama dan harga menu wajib valid" }, { status: 400 });
  try {
    return NextResponse.json(await prisma.menu.update({ where: { id }, data: { name, price } }));
  } catch {
    return NextResponse.json({ error: "Menu tidak ditemukan" }, { status: 404 });
  }
}

export async function DELETE(_: Request, { params }: Ctx) {
  const g = await guard(["owner"]);
  if (!g.user) return g.res;
  const { id } = await params;
  try {
    await prisma.menu.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Menu tidak ditemukan" }, { status: 404 });
  }
}
