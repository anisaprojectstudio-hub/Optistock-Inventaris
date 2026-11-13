import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { COOKIE, HOME, ROLES, ROLE_SHORT, signToken, type Role } from "@/lib/session-core";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const username = String(body?.username ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const user = username ? await prisma.user.findUnique({ where: { username } }) : null;
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !ok) return NextResponse.json({ error: "Username atau password salah" }, { status: 401 });

  const role = user.role as Role;
  const chosen = String(body?.role ?? "");
  if (chosen && ROLES.includes(chosen as Role) && chosen !== role)
    return NextResponse.json({ error: `Akun ini bukan ${ROLE_SHORT[chosen as Role]}. Pilih peran yang sesuai.` }, { status: 403 });
  const token = await signToken({ id: user.id, username: user.username, name: user.name, role });
  const res = NextResponse.json({ ok: true, home: HOME[role] });
  res.cookies.set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 });
  return res;
}
