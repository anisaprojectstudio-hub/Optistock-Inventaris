"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Polling ringan agar tampilan Owner ikut berubah saat Kasir/Gudang di perangkat lain bertransaksi. */
export function AutoRefresh({ ms = 5000 }: { ms?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, ms);
    return () => clearInterval(t);
  }, [router, ms]);
  return null;
}
