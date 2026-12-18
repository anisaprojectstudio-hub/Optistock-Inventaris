import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { HOME } from "@/lib/session-core";

export const dynamic = "force-dynamic";

export default async function Root() {
  const s = await getSession();
  redirect(s ? HOME[s.role] : "/login");
}
