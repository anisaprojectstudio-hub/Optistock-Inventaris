import type { Prisma } from "@prisma/client";
import { daysUntil } from "./utils";

type Tx = Prisma.TransactionClient;
const EPS = 1e-9;

type StockLike = {
  quantity: number;
  expiryDate: Date | string;
  batches?: { quantity: number; expiryDate: Date | string }[];
};

/** Stok yang masih layak dijual; item lama tanpa batch memakai expiry item. */
export function availableStock(item: StockLike) {
  if (!item.batches?.length) return daysUntil(item.expiryDate) >= 0 ? item.quantity : 0;
  return item.batches
    .filter((batch) => batch.quantity > EPS && daysUntil(batch.expiryDate) >= 0)
    .reduce((total, batch) => total + batch.quantity, 0);
}

/** Item lama tanpa batch → buat 1 batch dari stok & expiry yang ada. */
async function ensureBatches(tx: Tx, itemId: string) {
  if (await tx.stockBatch.count({ where: { itemId } })) return;
  const item = await tx.item.findUnique({ where: { id: itemId } });
  if (item && item.quantity > EPS)
    await tx.stockBatch.create({ data: { itemId, quantity: item.quantity, expiryDate: item.expiryDate } });
}

/** Sinkronkan Item.quantity (total batch) dan Item.expiryDate (batch aktif terdekat). */
export async function syncItem(tx: Tx, itemId: string) {
  await tx.stockBatch.deleteMany({ where: { itemId, quantity: { lte: EPS } } });
  const batches = await tx.stockBatch.findMany({ where: { itemId }, orderBy: { expiryDate: "asc" } });
  const quantity = batches.reduce((s, b) => s + b.quantity, 0);
  await tx.item.update({
    where: { id: itemId },
    data: { quantity, ...(batches[0] && { expiryDate: batches[0].expiryDate }) },
  });
}

/** FEFO: penjualan melewati batch kedaluwarsa; opname boleh mengurangi stok apa pun. */
export async function consumeFefo(tx: Tx, itemId: string, amount: number, includeExpired = false) {
  await ensureBatches(tx, itemId);
  let remaining = amount;
  const allBatches = await tx.stockBatch.findMany({
    where: { itemId, quantity: { gt: EPS } },
    orderBy: { expiryDate: "asc" },
  });
  const batches = includeExpired ? allBatches : allBatches.filter((b) => daysUntil(b.expiryDate) >= 0);
  for (const b of batches) {
    if (remaining <= EPS) break;
    const take = Math.min(b.quantity, remaining);
    await tx.stockBatch.update({ where: { id: b.id }, data: { quantity: b.quantity - take } });
    remaining -= take;
  }
  await syncItem(tx, itemId);
  return remaining;
}

export async function addBatch(tx: Tx, itemId: string, quantity: number, expiryDate: Date) {
  await ensureBatches(tx, itemId);
  await tx.stockBatch.create({ data: { itemId, quantity, expiryDate } });
  await syncItem(tx, itemId);
}

/** Koreksi manual dari form Edit: semua batch disatukan menjadi satu. */
export async function setSingleBatch(tx: Tx, itemId: string, quantity: number, expiryDate: Date) {
  await tx.stockBatch.deleteMany({ where: { itemId } });
  if (quantity > EPS) await tx.stockBatch.create({ data: { itemId, quantity, expiryDate } });
  await tx.item.update({ where: { id: itemId }, data: { quantity, expiryDate } });
}

/** Penyesuaian stock opname: turun → FEFO, naik → tambah ke batch dengan expiry terjauh. */
export async function adjustTo(tx: Tx, itemId: string, current: number, actual: number) {
  const diff = actual - current;
  if (diff < -EPS) return consumeFefo(tx, itemId, -diff, true);
  if (diff > EPS) {
    await ensureBatches(tx, itemId);
    const latest = await tx.stockBatch.findFirst({ where: { itemId }, orderBy: { expiryDate: "desc" } });
    if (latest) await tx.stockBatch.update({ where: { id: latest.id }, data: { quantity: latest.quantity + diff } });
    else {
      const item = await tx.item.findUnique({ where: { id: itemId } });
      if (item) await tx.stockBatch.create({ data: { itemId, quantity: diff, expiryDate: item.expiryDate } });
    }
    await syncItem(tx, itemId);
  }
}
