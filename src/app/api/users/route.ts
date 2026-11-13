import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/auth";
import { ROLES, type Role } from "@/lib/session-core";

export async function POST(req: Request) {
  const g = await guard(["owner"]);
  if (!g.user) return g.res;
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const username = String(body?.username ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const role = String(body?.role ?? "") as Role;
  if (!name) return NextResponse.json({ error: "Nama wajib diisi" }, { status: 400 });
  if (!/^[a-z0-9_.-]{3,}$/.test(username))
    return NextResponse.json({ error: "Username minimal 3 karakter (huruf/angka/._-)" }, { status: 400 });
  if (password.length < 6) return NextResponse.json({ error: "Password minimal 6 karakter" }, { status: 400 });
  if (!ROLES.includes(role)) return NextResponse.json({ error: "Peran tidak valid" }, { status: 400 });
  try {
    const u = await prisma.user.create({
      data: { name, username, role, passwordHash: await bcrypt.hash(password, 10) },
      select: { id: true, username: true, name: true, role: true },
    });
    return NextResponse.json(u, { status: 201 });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002")
      return NextResponse.json({ error: "Username sudah dipakai" }, { status: 409 });
    throw e;
  }
}
