import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";
import { buildAlerts } from "@/lib/alerts";

export async function GET() {
  const g = await guard(["owner", "gudang"]);
  if (!g.user) return g.res;
  return NextResponse.json({ alerts: buildAlerts(await prisma.item.findMany()) });
}
