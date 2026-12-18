import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { UsersClient } from "./UsersClient";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const me = await requireSession();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, username: true, role: true },
  });
  return <UsersClient users={users} meId={me.id} />;
}
