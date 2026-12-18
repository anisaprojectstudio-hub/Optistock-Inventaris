// Aman dipakai di Edge (middleware): hanya bergantung pada `jose`.
import { SignJWT, jwtVerify } from "jose";

export const ROLES = ["owner", "gudang", "kasir", "dapur"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_SHORT: Record<Role, string> = { owner: "Pemilik", kasir: "Kasir", dapur: "Dapur", gudang: "Gudang" };
export const ROLE_LABEL: Record<Role, string> = {
  owner: "Owner / Pemilik",
  gudang: "Staff Gudang",
  kasir: "Kasir / Barista",
  dapur: "Kitchen / Dapur",
};

export type SessionUser = { id: string; username: string; name: string; role: Role };

export const COOKIE = "optistock_session";
const secret = new TextEncoder().encode(process.env.AUTH_SECRET ?? "optistock-local-dev-secret-change-me");

export async function signToken(u: SessionUser) {
  return new SignJWT({ ...u })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret);
}

export async function verifyToken(token?: string): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    const role = payload.role as Role;
    if (!ROLES.includes(role)) return null;
    return { id: String(payload.id), username: String(payload.username), name: String(payload.name), role };
  } catch {
    return null;
  }
}

/** Matriks hak akses (RBAC). Satu sumber kebenaran untuk navigasi, middleware, dan UI. */
export const NAV = [
  { href: "/dashboard", label: "Dasbor", icon: "dashboard", roles: ["owner"] },
  { href: "/dashboard/inventory", label: "Inventory", icon: "inventory", roles: ["owner", "gudang"] },
  { href: "/dashboard/pos", label: "Kasir (POS)", icon: "pos", roles: ["owner", "kasir"] },
  { href: "/dashboard/transactions", label: "Transaksi", icon: "transactions", roles: ["owner", "kasir"] },
  { href: "/dashboard/dapur", label: "Dapur", icon: "dapur", roles: ["owner", "dapur"] },
  { href: "/dashboard/opname", label: "Stock Opname", icon: "opname", roles: ["owner", "gudang", "dapur"] },
  { href: "/dashboard/recipes", label: "Resep Menu", icon: "recipes", roles: ["owner", "dapur"] },
  { href: "/dashboard/reports", label: "Laporan", icon: "reports", roles: ["owner"] },
  { href: "/dashboard/users", label: "Pengguna", icon: "users", roles: ["owner"] },
] as const satisfies readonly { href: string; label: string; icon: string; roles: readonly Role[] }[];

// URL alias per peran; next.config.mjs meneruskannya ke halaman /dashboard/* yang sebenarnya.
export const HOME: Record<Role, string> = {
  owner: "/beranda",
  gudang: "/inventori-gudang",
  kasir: "/pos",
  dapur: "/dapur",
};

export function canAccess(role: Role, path: string): boolean {
  const entry = NAV.find((n) =>
    n.href === "/dashboard" ? path === "/dashboard" : path === n.href || path.startsWith(n.href + "/"),
  );
  return !!entry && (entry.roles as readonly Role[]).includes(role);
}
