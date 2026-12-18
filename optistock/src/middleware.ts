import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, HOME, canAccess, verifyToken } from "@/lib/session-core";

export async function middleware(req: NextRequest) {
  const user = await verifyToken(req.cookies.get(COOKIE)?.value);
  if (!user) return NextResponse.redirect(new URL("/login", req.url));
  // Role tidak berhak → redirect otomatis ke halaman utama perannya (Kasir → POS).
  if (!canAccess(user.role, req.nextUrl.pathname)) return NextResponse.redirect(new URL(HOME[user.role], req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*"] };
