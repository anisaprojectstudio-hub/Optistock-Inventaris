export type ItemInput = { name: string; quantity: number; unit: string; expiryDate: Date; minStock: number; costPerUnit?: number };

export function parseItem(body: any): { data?: ItemInput; error?: string } {
  const name = String(body?.name ?? "").trim();
  const unit = String(body?.unit ?? "").trim();
  const quantity = Number(body?.quantity);
  const minStock = Number(body?.minStock ?? 0);
  const expiryDate = new Date(body?.expiryDate);
  const costPerUnit = body?.costPerUnit === undefined || body?.costPerUnit === "" ? undefined : Number(body.costPerUnit);
  if (!name) return { error: "Nama bahan wajib diisi" };
  if (!unit) return { error: "Satuan wajib diisi" };
  if (!Number.isFinite(quantity) || quantity < 0) return { error: "Jumlah harus angka ≥ 0" };
  if (!Number.isFinite(minStock) || minStock < 0) return { error: "Stok minimum harus angka ≥ 0" };
  if (costPerUnit !== undefined && (!Number.isFinite(costPerUnit) || costPerUnit < 0)) return { error: "Harga beli harus angka ≥ 0" };
  if (isNaN(expiryDate.getTime())) return { error: "Tanggal kedaluwarsa tidak valid" };
  return { data: { name, unit, quantity, minStock, expiryDate, ...(costPerUnit !== undefined && { costPerUnit }) } };
}
