import { daysUntil, fmtDate, fmtNum } from "./utils";

export type AlertLevel = "bahaya" | "warning";
export type AlertRow = {
  id: string; name: string; level: AlertLevel; kind: "habis" | "kedaluwarsa" | "hari-ini" | "exp" | "menipis";
  label: string; detail: string; days: number;
};
type Src = { id: string; name: string; unit: string; quantity: number; minStock: number; expiryDate: Date | string };

/**
 * Klasifikasi harian untuk panel "Perlu Perhatian" (dihitung dari tanggal sistem setiap dipanggil):
 *  - Bahaya : stok 0, sudah kedaluwarsa, atau kedaluwarsa hari ini
 *  - Warning: H-3 s/d H-1 sebelum kedaluwarsa, atau stok ≤ stok minimum
 */
export function buildAlerts(items: Src[]): AlertRow[] {
  const rows: AlertRow[] = [];
  for (const i of items) {
    const days = daysUntil(i.expiryDate);
    const qty = `${fmtNum(i.quantity)} ${i.unit}`;
    const base = { id: i.id, name: i.name, days };
    if (i.quantity <= 0) rows.push({ ...base, level: "bahaya", kind: "habis", label: "Stok habis", detail: `${qty} • Segera lakukan pengadaan` });
    else if (days < 0) rows.push({ ...base, level: "bahaya", kind: "kedaluwarsa", label: "Kedaluwarsa", detail: `${qty} • Sejak ${fmtDate(i.expiryDate)}` });
    else if (days === 0) rows.push({ ...base, level: "bahaya", kind: "hari-ini", label: "Exp hari ini", detail: `${qty} • Gunakan hari ini` });
    else if (days <= 3) rows.push({ ...base, level: "warning", kind: "exp", label: `H-${days}`, detail: `${qty} • Kedaluwarsa ${fmtDate(i.expiryDate)}` });
    else if (i.quantity <= i.minStock) rows.push({ ...base, level: "warning", kind: "menipis", label: "Stok menipis", detail: `${qty} • Minimum ${fmtNum(i.minStock)} ${i.unit}` });
  }
  const order = { bahaya: 0, warning: 1 } as const;
  return rows.sort((a, b) => order[a.level] - order[b.level] || a.days - b.days);
}
