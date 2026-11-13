import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { HOME } from "@/lib/session-core";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const s = await getSession();
  if (s) redirect(HOME[s.role]);
  return <LoginForm />;
}
