import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";

export async function POST(req: Request) {
  const g = await guard(["owner"]);
  if (!g.user) return g.res;
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const price = Number(body?.price);
  if (!name || !Number.isFinite(price) || price < 0)
    return NextResponse.json({ error: "Nama dan harga menu wajib valid" }, { status: 400 });
  return NextResponse.json(await prisma.menu.create({ data: { name, price } }), { status: 201 });
}
