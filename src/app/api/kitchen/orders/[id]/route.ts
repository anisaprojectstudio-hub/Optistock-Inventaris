import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(["owner", "dapur"]);
  if (!g.user) return g.res;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (body?.status !== "DONE") return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
  try {
    const order = await prisma.order.update({
      where: { id },
      data: { status: "DONE", completedAt: new Date(), completedBy: g.user.name },
    });
    return NextResponse.json(order);
  } catch {
    return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
  }
}
