import { prisma } from "@/lib/prisma";
import { availableStock } from "@/lib/stock";
import { PosClient } from "./PosClient";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const menus = await prisma.menu.findMany({
    include: { recipes: { include: { item: { include: { batches: true } } } } },
    orderBy: { name: "asc" },
  });
  return (
    <PosClient
      menus={menus.map((m) => ({
        id: m.id,
        name: m.name,
        price: m.price,
        maxPortions: m.recipes.length
          ? Math.floor(Math.min(...m.recipes.map((r) => (availableStock(r.item) + 1e-9) / r.amountUsed)))
          : 0,
        recipes: m.recipes.map((r) => ({ itemName: r.item.name, unit: r.item.unit, amountUsed: r.amountUsed, stock: availableStock(r.item) })),
      }))}
    />
  );
}
