import type { Flag } from "@/lib/utils";

export function Badge({ flag }: { flag: Flag }) {
  const cls = flag.tone === "danger" ? "bg-red-100 text-red-700 ring-red-200" : "bg-amber-100 text-amber-800 ring-amber-200";
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${cls}`}>{flag.label}</span>
  );
}
