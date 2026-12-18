"use client";
import { useEffect } from "react";
import { useToast } from "./Toast";

/** Toast peringatan saat halaman dibuka (dan saat jumlah item bermasalah berubah). */
export function ExpiryToast({ soon, expired }: { soon: number; expired: number }) {
  const toast = useToast();
  useEffect(() => {
    const parts: string[] = [];
    if (soon) parts.push(`${soon} Item hampir kedaluwarsa`);
    if (expired) parts.push(`${expired} Item sudah kedaluwarsa`);
    if (parts.length) toast(parts.join(" · "), "warn");
  }, [soon, expired, toast]);
  return null;
}
