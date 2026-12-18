import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { COOKIE, verifyToken, type Role, type SessionUser } from "./session-core";

export async function getSession(): Promise<SessionUser | null> {
  return verifyToken((await cookies()).get(COOKIE)?.value);
}

export async function requireSession(): Promise<SessionUser> {
  const s = await getSession();
  if (!s) redirect("/login");
  return s;
}

/** Penjaga untuk API route — otorisasi di sisi server, tidak hanya di UI/middleware. */
export async function guard(roles: readonly Role[]) {
  const user = await getSession();
  if (!user) return { user: null, res: NextResponse.json({ error: "Belum login" }, { status: 401 }) } as const;
  if (!roles.includes(user.role))
    return { user: null, res: NextResponse.json({ error: "Akses ditolak untuk peran Anda" }, { status: 403 }) } as const;
  return { user, res: null } as const;
}
