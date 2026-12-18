"use client";
import { useEffect, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtRp } from "@/lib/utils";

type Point = { label: string; revenue: number; stockUsed: number };

/** Grafik 7 hari: penjualan vs nilai stok terpakai. Data dari /api/analytics/weekly, diperbarui tiap 10 detik. */
export function SalesChart() {
  const [data, setData] = useState<Point[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/analytics/weekly", { cache: "no-store" });
        if (!res.ok) throw new Error();
        const json = await res.json();
        if (alive) { setData(json.data); setFailed(false); }
      } catch {
        if (alive) setFailed(true);
      }
    };
    load();
    const t = setInterval(load, 10_000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  return (
    <section className="card">
      <div className="mb-3 flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between">
        <h2>Penjualan vs Stok Terpakai</h2>
        <span className="text-xs font-semibold text-brand">7 hari terakhir</span>
      </div>
      <div className="h-64 w-full min-w-0">
        {!data ? (
          <p className="grid h-full place-items-center text-gray-500">{failed ? "Gagal memuat grafik" : "Memuat grafik…"}</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#6b7280" }} tickLine={false} axisLine={false} />
              <YAxis
                tick={{ fontSize: 12, fill: "#6b7280" }} tickLine={false} axisLine={false} width={44}
                tickFormatter={(v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1).replace(".", ",")} jt` : `${Math.round(v / 1000)} rb`)}
              />
              <Tooltip formatter={(v: number) => fmtRp(v)} />
              <Legend verticalAlign="top" height={28} iconType="plainline" />
              <Line type="monotone" dataKey="revenue" name="Penjualan" stroke="#0F766E" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="stockUsed" name="Stok terpakai (nilai HPP)" stroke="#94a3b8" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
