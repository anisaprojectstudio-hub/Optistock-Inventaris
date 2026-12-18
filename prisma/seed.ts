import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { consumeFefo } from "../src/lib/stock";

const prisma = new PrismaClient();

const at = (daysAgo: number, hour: number) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 15, 0, 0);
  return d;
};
const expiry = (n: number) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
};

async function main() {
  await prisma.order.deleteMany();
  await prisma.stockAdjustment.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.opnameLog.deleteMany();
  await prisma.recipe.deleteMany();
  await prisma.menu.deleteMany();
  await prisma.item.deleteMany();
  await prisma.user.deleteMany();

  // ---- Pengguna demo ----
  const users = [
    { username: "owner", name: "Budi (Owner)", role: "owner", pw: "owner123" },
    { username: "gudang", name: "Sari (Gudang)", role: "gudang", pw: "gudang123" },
    { username: "kasir", name: "Rian (Kasir)", role: "kasir", pw: "kasir123" },
    { username: "dapur", name: "Dewi (Dapur)", role: "dapur", pw: "dapur123" },
  ];
  const created: Record<string, { id: string; name: string }> = {};
  for (const u of users) {
    created[u.role] = await prisma.user.create({
      data: { username: u.username, name: u.name, role: u.role, passwordHash: await bcrypt.hash(u.pw, 10) },
      select: { id: true, name: true },
    });
  }

  // ---- Bahan baku (+ batch untuk FEFO) ----
  const mk = async (name: string, unit: string, minStock: number, costPerUnit: number, batches: [number, number][]) => {
    const sorted = [...batches].sort((a, b) => a[1] - b[1]);
    const item = await prisma.item.create({
      data: {
        name, unit, minStock, costPerUnit,
        quantity: batches.reduce((s, b) => s + b[0], 0),
        expiryDate: expiry(sorted[0][1]),
      },
    });
    for (const [quantity, days] of batches)
      if (quantity > 0) await prisma.stockBatch.create({ data: { itemId: item.id, quantity, expiryDate: expiry(days) } });
    return item;
  };
  const susu = await mk("Susu UHT", "Liter", 2, 18000, [[3, 2], [2, 12]]); // batch H-2 → peringatan + FEFO
  const kopi = await mk("Biji Kopi", "Kg", 1, 150000, [[3, 90]]);
  const gula = await mk("Gula Aren Cair", "Liter", 1, 40000, [[4, 60]]);
  const cokelat = await mk("Bubuk Cokelat", "Kg", 0.5, 120000, [[0.4, 120]]); // stok menipis
  const roti = await mk("Roti Tawar", "Pcs", 4, 2000, [[12, -1]]); // sudah kedaluwarsa
  const daging = await mk("Daging Sapi Slice", "Kg", 1, 130000, [[2, 10]]);

  // ---- Menu + resep ----
  const defs = [
    { name: "Kopi Susu Gula Aren", price: 22000, rec: [[susu, 0.2], [kopi, 0.018], [gula, 0.02]] },
    { name: "Es Cokelat", price: 24000, rec: [[cokelat, 0.03], [susu, 0.15]] },
    { name: "Sandwich Daging", price: 35000, rec: [[roti, 2], [daging, 0.08]] },
  ] as const;

  const menus: { id: string; name: string; price: number; cost: number }[] = [];
  for (const d of defs) {
    const menu = await prisma.menu.create({ data: { name: d.name, price: d.price } });
    let cost = 0;
    for (const [item, amount] of d.rec) {
      await prisma.recipe.create({ data: { menuId: menu.id, itemId: item.id, amountUsed: amount } });
      cost += amount * item.costPerUnit;
    }
    menus.push({ id: menu.id, name: d.name, price: d.price, cost });
  }

  // ---- Riwayat transaksi 7 hari terakhir (data demo untuk dasbor & laporan) ----
  for (let day = 6; day >= 0; day--) {
    for (let m = 0; m < menus.length; m++) {
      const qty = ((day * 3 + m * 2) % 5) + 1;
      const menu = menus[m];
      await prisma.transaction.create({
        data: {
          menuId: menu.id, menuName: menu.name, userId: created.kasir.id, cashierName: created.kasir.name,
          qty, unitPrice: menu.price, totalPrice: menu.price * qty, totalCost: menu.cost * qty,
          createdAt: at(day, 9 + m * 3),
        },
      });
    }
  }
  // ---- Antrean dapur contoh ----
  const mkOrder = (orderNo: string, status: string, minsAgo: number, orderType: string, note: string | null, items: [string, number][]) => {
    const createdAt = new Date(Date.now() - minsAgo * 60000);
    return prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNo, status, orderType, note, cashierName: created.kasir.name, userId: created.kasir.id,
          total: items.reduce((s, [n, q]) => s + (menus.find((m) => m.name === n)?.price ?? 0) * q, 0),
          createdAt,
          ...(status === "DONE" && { completedAt: new Date(Date.now() - (minsAgo - 4) * 60000), completedBy: created.dapur.name }),
          items: { create: items.map(([menuName, qty]) => ({ menuName, qty })) },
          transactions: {
            create: items.map(([menuName, qty]) => {
              const menu = menus.find((m) => m.name === menuName);
              if (!menu) throw new Error(`Menu demo tidak ditemukan: ${menuName}`);
              return {
                menuId: menu.id,
                menuName: menu.name,
                userId: created.kasir.id,
                cashierName: created.kasir.name,
                qty,
                unitPrice: menu.price,
                totalPrice: menu.price * qty,
                totalCost: menu.cost * qty,
                createdAt,
              };
            }),
          },
        },
      });

      for (const [menuName, qty] of items) {
        const menu = menus.find((m) => m.name === menuName);
        if (!menu) throw new Error(`Menu demo tidak ditemukan: ${menuName}`);
        const fullMenu = await tx.menu.findUniqueOrThrow({
          where: { id: menu.id },
          include: { recipes: true },
        });
        for (const recipe of fullMenu.recipes) {
          const remaining = await consumeFefo(tx, recipe.itemId, recipe.amountUsed * qty);
          if (remaining > 1e-9) throw new Error(`Stok demo tidak cukup untuk ${menuName}`);
        }
      }
      return order;
    });
  };
  await mkOrder("KS-001", "DONE", 40, "dine-in", null, [["Kopi Susu Gula Aren", 2]]);
  await mkOrder("KS-002", "PENDING", 3, "dine-in", "kurangi gula", [["Kopi Susu Gula Aren", 1], ["Es Cokelat", 1]]);
  await mkOrder("KS-003", "PENDING", 1, "takeaway", "tanpa es", [["Es Cokelat", 2]]);

  // ---- Riwayat stock opname contoh ----
  await prisma.stockAdjustment.create({
    data: { itemId: gula.id, itemName: gula.name, unit: gula.unit, systemStock: 4.5, actualStock: 4, difference: -0.5, location: "Gudang utama", note: "Selisih pemakaian saat kalibrasi mesin", staffName: created.gudang.name, userId: created.gudang.id, createdAt: at(1, 16) },
  });

  console.log("Seed selesai ✔  (owner/owner123, gudang/gudang123, kasir/kasir123, dapur/dapur123)");
}

main().finally(() => prisma.$disconnect());
