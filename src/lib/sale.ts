import type { Prisma } from "@prisma/client";
import { availableStock, consumeFefo } from "./stock";
import type { SessionUser } from "./session-core";

type Tx = Prisma.TransactionClient;

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const ORDER_TYPES = ["dine-in", "takeaway"] as const;
export const PAYMENT_METHODS = ["QRIS", "Tunai", "Debit"] as const;

async function nextOrderNo(tx: Tx) {
  const rows = await tx.order.findMany({ select: { orderNo: true } });
  const max = rows.reduce((m, r) => Math.max(m, parseInt(r.orderNo.replace(/\D/g, "")) || 0), 0);
  return `KS-${String(max + 1).padStart(3, "0")}`;
}

export type SaleLine = { menuId: string; qty: number };

/**
 * Satu pesanan = potong stok (FEFO) per resep + catat Transaction per baris
 * + buat Order berstatus PENDING yang langsung muncul di layar Dapur. Semua atomik.
 */
export async function sellOrder(
  tx: Tx,
  user: SessionUser,
  lines: SaleLine[],
  opts: { orderType?: string; paymentMethod?: string; note?: string | null } = {},
) {
  if (!lines.length) throw new HttpError(400, "Keranjang kosong");
  const orderType = ORDER_TYPES.find((t) => t === opts.orderType) ?? "dine-in";
  const paymentMethod = PAYMENT_METHODS.find((m) => m === opts.paymentMethod) ?? "QRIS";
  const note = opts.note?.trim().slice(0, 200) || null;

  const done: { menuId: string; name: string; qty: number; unitPrice: number; cost: number }[] = [];
  const requirements = new Map<string, { name: string; amount: number; unit: string; item: { quantity: number; expiryDate: Date; batches: { quantity: number; expiryDate: Date }[] } }>();

  for (const l of lines) {
    const menu = await tx.menu.findUnique({
      where: { id: l.menuId },
      include: { recipes: { include: { item: { include: { batches: true } } } } },
    });
    if (!menu) throw new HttpError(404, "Menu tidak ditemukan");
    if (!menu.recipes.length) throw new HttpError(422, `Menu "${menu.name}" belum punya resep`);

    let cost = 0;
    for (const r of menu.recipes) {
      const amount = r.amountUsed * l.qty;
      cost += amount * r.item.costPerUnit;
      const required = requirements.get(r.itemId) ?? {
        name: r.item.name,
        amount: 0,
        unit: r.item.unit,
        item: r.item,
      };
      required.amount += amount;
      requirements.set(r.itemId, required);
    }
    done.push({ menuId: menu.id, name: menu.name, qty: l.qty, unitPrice: menu.price, cost });
  }

  const short = [...requirements.values()].filter((r) => availableStock(r.item) < r.amount - 1e-9);
  if (short.length)
    throw new HttpError(409, `Stok tidak cukup: ${short.map((r) => r.name).join(", ")}`);

  for (const [itemId, required] of requirements) {
    const remaining = await consumeFefo(tx, itemId, required.amount);
    if (remaining > 1e-9) throw new HttpError(409, `Stok tidak cukup: ${required.name}`);
  }

  const used = [...requirements.values()].map(({ name, amount, unit }) => ({ name, amount, unit }));
  const total = done.reduce((s, d) => s + d.unitPrice * d.qty, 0);
  const order = await tx.order.create({
    data: {
      orderNo: await nextOrderNo(tx), orderType, paymentMethod, note, total,
      cashierName: user.name, userId: user.id,
      items: { create: done.map((d) => ({ menuName: d.name, qty: d.qty })) },
    },
  });
  for (const d of done)
    await tx.transaction.create({
      data: {
        menuId: d.menuId, menuName: d.name, userId: user.id, cashierName: user.name, qty: d.qty,
        unitPrice: d.unitPrice, totalPrice: d.unitPrice * d.qty, totalCost: d.cost, orderId: order.id,
      },
    });

  return {
    ok: true as const,
    orderNo: order.orderNo, orderType, paymentMethod, note, total,
    createdAt: order.createdAt.toISOString(), cashier: user.name,
    lines: done.map((d) => ({ name: d.name, qty: d.qty, total: d.unitPrice * d.qty })),
    deducted: used,
  };
}
