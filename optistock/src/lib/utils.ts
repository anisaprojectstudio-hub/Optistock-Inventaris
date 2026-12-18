export const WARNING_DAYS = 3;

export function daysUntil(date: Date | string): number {
  const d = new Date(date);
  const today = new Date();
  d.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - today.getTime()) / 86_400_000);
}

export type ItemLike = { quantity: number; minStock: number; expiryDate: Date | string };
export type Flag = { key: string; label: string; tone: "danger" | "warn" };

/** Semua masalah pada sebuah item (bisa lebih dari satu). */
export function getFlags(item: ItemLike): Flag[] {
  const flags: Flag[] = [];
  const days = daysUntil(item.expiryDate);
  if (days < 0) flags.push({ key: "expired", label: "Kedaluwarsa", tone: "danger" });
  else if (days <= WARNING_DAYS)
    flags.push({ key: "soon", label: days === 0 ? "Exp hari ini" : `H-${days}`, tone: "warn" });
  if (item.quantity <= 0) flags.push({ key: "empty", label: "Habis", tone: "danger" });
  else if (item.quantity <= item.minStock) flags.push({ key: "low", label: "Menipis", tone: "warn" });
  return flags;
}

export const fmtDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export const fmtNum = (n: number) => Number(n.toFixed(3)).toLocaleString("id-ID");
export const fmtRp = (n: number) => "Rp " + n.toLocaleString("id-ID");

/** yyyy-mm-dd (zona lokal) untuk <input type="date"> */
export function toDateInput(d: Date | string) {
  const x = new Date(d);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
}
