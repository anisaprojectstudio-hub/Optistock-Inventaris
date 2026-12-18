import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { RecipesClient } from "./RecipesClient";

export const dynamic = "force-dynamic";

export default async function RecipesPage() {
  const user = await requireSession();
  const isOwner = user.role === "owner"; // Dapur: hanya lihat resep, tanpa harga jual
  const [menus, items] = await Promise.all([
    prisma.menu.findMany({ orderBy: { name: "asc" }, include: { recipes: { include: { item: true } } } }),
    isOwner ? prisma.item.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, unit: true } }) : Promise.resolve([]),
  ]);
  return (
    <RecipesClient
      canEdit={isOwner}
      items={items}
      menus={menus.map((m) => ({
        id: m.id,
        name: m.name,
        ...(isOwner && { price: m.price }),
        recipes: m.recipes.map((r) => ({ itemId: r.itemId, name: r.item.name, unit: r.item.unit, amountUsed: r.amountUsed })),
      }))}
    />
  );
}
