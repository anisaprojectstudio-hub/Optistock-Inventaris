import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";

// Dipolling layar Dapur setiap beberapa detik.
export async function GET() {
  const g = await guard(["owner", "dapur"]);
  if (!g.user) return g.res;
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const [pending, done] = await Promise.all([
    prisma.order.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { items: true } }),
    prisma.order.findMany({ where: { status: "DONE", completedAt: { gte: since } }, orderBy: { completedAt: "desc" }, take: 6, include: { items: true } }),
  ]);
  return NextResponse.json({ pending, done });
}
