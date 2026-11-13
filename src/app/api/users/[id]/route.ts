import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(["owner"]);
  if (!g.user) return g.res;
  const { id } = await params;
  if (id === g.user.id) return NextResponse.json({ error: "Tidak bisa menghapus akun sendiri" }, { status: 400 });
  try {
    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Pengguna tidak ditemukan" }, { status: 404 });
  }
}
