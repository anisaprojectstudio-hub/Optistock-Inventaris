import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { daysUntil, WARNING_DAYS } from "@/lib/utils";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ExpiryToast } from "@/components/ExpiryToast";
import { InventoryClient } from "./InventoryClient";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const user = await requireSession();
  const showCost = user.role === "owner"; // data finansial hanya Owner
  const items = await prisma.item.findMany({ orderBy: { expiryDate: "asc" }, include: { _count: { select: { batches: true } } } });
  const expiring = items.filter((i) => daysUntil(i.expiryDate) <= WARNING_DAYS);
  const expired = expiring.filter((i) => daysUntil(i.expiryDate) < 0).length;

  return (
    <>
      <AutoRefresh />
      <ExpiryToast soon={expiring.length - expired} expired={expired} />
      <InventoryClient
        showCost={showCost}
        items={items.map((i) => ({
          id: i.id, name: i.name, quantity: i.quantity, unit: i.unit, minStock: i.minStock,
          expiryDate: i.expiryDate.toISOString(), batchCount: i._count.batches,
          ...(showCost && { costPerUnit: i.costPerUnit }),
        }))}
      />
    </>
  );
}
