"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { useToast } from "@/components/Toast";
import { fmtNum } from "@/lib/utils";

type Item = { id: string; name: string; unit: string; quantity: number };

export function OpnameClient({ items, officer }: { items: Item[]; officer: string }) {
  const router = useRouter();
  const toast = useToast();
  const [actual, setActual] = useState<Record<string, string>>(() =>
    Object.fromEntries(items.map((i) => [i.id, String(i.quantity)])),
  );
  const [location, setLocation] = useState("Gudang utama");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const diffOf = (i: Item) => {
    const v = Number(actual[i.id]);
    return Number.isFinite(v) && actual[i.id] !== "" ? v - i.quantity : 0;
  };
  const changed = items.filter((i) => Math.abs(diffOf(i)) > 1e-9);
  const invalid = items.some((i) => actual[i.id] === "" || Number(actual[i.id]) < 0 || isNaN(Number(actual[i.id])));

  async function save() {
    setBusy(true);
    const res = await fetch("/api/opname", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ counts: items.map((i) => ({ itemId: i.id, actual: Number(actual[i.id]) })), location, note }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) return toast(json.error ?? "Gagal menyimpan", "error");
    toast(json.changed ? `Stock Opname Passed — ${json.changed} item diperbarui` : "Stock Opname Passed — semua stok sesuai");
    setNote("");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <header>
        <h1>Stock Opname</h1>
        <p className="text-gray-500">Bandingkan stok sistem dengan hitungan fisik; selisih dihitung otomatis dan dicatat.</p>
      </header>

      <div className="card grid gap-3 sm:grid-cols-3">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-gray-600">Penanggung jawab</span>
          <input className="input bg-gray-50" value={officer} readOnly />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-gray-600">Lokasi gudang</span>
          <input className="input" value={location} onChange={(e) => setLocation(e.target.value)} />
        </label>
        <label className="block space-y-1 sm:col-span-3">
          <span className="text-xs font-semibold text-gray-600">Catatan penyesuaian (alasan selisih)</span>
          <input className="input" placeholder="Contoh: selisih pemakaian saat kalibrasi mesin" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>

      <div className="space-y-2">
        {items.map((i) => {
          const d = diffOf(i);
          const nonZero = Math.abs(d) > 1e-9;
          return (
            <div key={i.id} className="card !p-3">
              <p className="truncate font-semibold">{i.name}</p>
              <div className="mt-2 grid grid-cols-3 items-end gap-3">
                <div>
                  <p className="text-xs text-gray-500">Stok Sistem</p>
                  <p className="text-lg font-bold">{fmtNum(i.quantity)} <span className="text-xs font-semibold text-gray-500">{i.unit}</span></p>
                </div>
                <label className="block">
                  <span className="text-xs text-gray-500">Stok Fisik Aktual</span>
                  <input
                    aria-label={`Stok fisik ${i.name}`}
                    type="number" inputMode="decimal" step="any" min="0"
                    className="input text-right text-lg font-bold"
                    value={actual[i.id]}
                    onChange={(e) => setActual({ ...actual, [i.id]: e.target.value })}
                  />
                </label>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Selisih</p>
                  <p className={`text-lg font-bold ${!nonZero ? "text-gray-400" : d < 0 ? "text-red-600" : "text-emerald-600"}`}>
                    {nonZero ? `${d > 0 ? "+" : "−"}${fmtNum(Math.abs(d))}` : "0"}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="sticky bottom-20 lg:bottom-4">
        <button className="btn-primary w-full !min-h-[52px] shadow-lg" disabled={busy || invalid} onClick={save}>
          <Save size={16} /> {busy ? "Menyimpan…" : `Simpan Opname${changed.length ? ` (${changed.length} selisih)` : ""}`}
        </button>
      </div>
    </div>
  );
}
