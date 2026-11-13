"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Eye, Pencil, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/Badge";
import { useToast } from "@/components/Toast";
import { daysUntil, fmtDate, fmtNum, fmtRp, getFlags, toDateInput, WARNING_DAYS } from "@/lib/utils";

type Item = { id: string; name: string; quantity: number; unit: string; expiryDate: string; minStock: number; costPerUnit?: number; batchCount?: number };
type Form = { name: string; quantity: string; unit: string; expiryDate: string; minStock: string; costPerUnit: string };
type Detail = {
  item: Item;
  batches: { id: string; quantity: number; expiryDate: string }[];
  recipes: { menuName: string; amountUsed: number }[];
  stockValue: number | null;
};

const emptyForm = (): Form => ({ name: "", quantity: "", unit: "", expiryDate: toDateInput(new Date()), minStock: "1", costPerUnit: "0" });

const sheet = "fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center md:p-4";
const panel = "max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 md:rounded-2xl";

export function InventoryClient({ items, showCost }: { items: Item[]; showCost: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(emptyForm());
  const [busy, setBusy] = useState(false);

  const open = (item: Item | "new") => {
    setEditing(item);
    setForm(
      item === "new"
        ? emptyForm()
        : { name: item.name, quantity: String(item.quantity), unit: item.unit, expiryDate: toDateInput(item.expiryDate), minStock: String(item.minStock), costPerUnit: String(item.costPerUnit ?? 0) },
    );
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const isNew = editing === "new";
    const res = await fetch(isNew ? "/api/items" : `/api/items/${(editing as Item).id}`, {
      method: isNew ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        costPerUnit: showCost ? form.costPerUnit : undefined,
        // jam 12 siang lokal supaya tanggal tidak bergeser karena zona waktu
        expiryDate: new Date(form.expiryDate + "T12:00:00").toISOString(),
      }),
    });
    setBusy(false);
    const json = await res.json();
    if (!res.ok) return toast(json.error ?? "Gagal menyimpan", "error");
    toast(isNew ? "Bahan ditambahkan" : "Perubahan disimpan");
    setEditing(null);
    router.refresh();
  }

  async function remove(item: Item) {
    if (!confirm(`Hapus "${item.name}"? Resep yang memakai bahan ini juga ikut terhapus.`)) return;
    const res = await fetch(`/api/items/${item.id}`, { method: "DELETE" });
    if (!res.ok) return toast("Gagal menghapus", "error");
    toast("Bahan dihapus");
    router.refresh();
  }

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  const rowTone = (i: Item) => {
    const days = daysUntil(i.expiryDate);
    return days < 0 || i.quantity <= 0 ? "bg-red-50" : days <= WARNING_DAYS ? "bg-amber-50" : "";
  };

  return (
    <div className="space-y-4">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1>Inventory</h1>
          <p className="text-gray-500">{items.length} jenis bahan baku</p>
        </div>
        <button className="btn-primary" onClick={() => open("new")}>
          <Plus size={16} /> <span className="hidden sm:inline">Tambah</span>
        </button>
      </header>

      {/* Tablet/desktop: tabel */}
      <div className="card hidden overflow-x-auto !p-0 md:block">
        <table className="w-full min-w-[640px] text-left">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-3 py-2.5">Bahan</th>
              <th className="px-3 py-2.5">Stok</th>
              <th className="px-3 py-2.5">Kedaluwarsa</th>
              {showCost && <th className="px-3 py-2.5">Harga beli</th>}
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} data-testid="item-row" className={`border-t border-gray-100 ${rowTone(i)}`}>
                <td className="px-3 py-3 font-semibold">{i.name}</td>
                <td className="px-3 py-3">{fmtNum(i.quantity)} {i.unit}</td>
                <td className="px-3 py-3">{fmtDate(i.expiryDate)}</td>
                {showCost && <td className="px-3 py-3">{fmtRp(i.costPerUnit ?? 0)}/{i.unit}</td>}
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-1">{getFlags(i).map((f) => <Badge key={f.key} flag={f} />)}</div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex justify-end gap-1">
                    <button aria-label={`Detail ${i.name}`} className="icon-btn text-gray-600 hover:bg-gray-100" onClick={() => setDetailId(i.id)}><Eye size={16} /></button>
                    <button aria-label={`Edit ${i.name}`} className="icon-btn text-gray-600 hover:bg-gray-100" onClick={() => open(i)}><Pencil size={16} /></button>
                    <button aria-label={`Hapus ${i.name}`} className="icon-btn text-red-600 hover:bg-red-100" onClick={() => remove(i)}><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {!items.length && <tr><td colSpan={showCost ? 6 : 5} className="px-3 py-8 text-center text-gray-500">Belum ada bahan baku.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Mobile: kartu vertikal */}
      <ul className="space-y-3 md:hidden">
        {items.map((i) => (
          <li key={i.id} data-testid="item-card" className={`card !p-3 ${rowTone(i)}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{i.name}</p>
                <p className="text-xs text-gray-500">Exp {fmtDate(i.expiryDate)}</p>
                {showCost && <p className="text-xs text-gray-500">{fmtRp(i.costPerUnit ?? 0)}/{i.unit}</p>}
              </div>
              <div className="text-right">
                <p className="text-lg font-bold">{fmtNum(i.quantity)} <span className="text-xs font-semibold text-gray-500">{i.unit}</span></p>
                <div className="flex flex-wrap justify-end gap-1">{getFlags(i).map((f) => <Badge key={f.key} flag={f} />)}</div>
              </div>
            </div>
            <div className="mt-2 flex justify-end gap-1 border-t border-gray-100 pt-2">
              <button aria-label={`Detail ${i.name}`} className="icon-btn text-gray-600 hover:bg-gray-100" onClick={() => setDetailId(i.id)}><Eye size={18} /></button>
              <button aria-label={`Edit ${i.name}`} className="icon-btn text-gray-600 hover:bg-gray-100" onClick={() => open(i)}><Pencil size={18} /></button>
              <button aria-label={`Hapus ${i.name}`} className="icon-btn text-red-600 hover:bg-red-100" onClick={() => remove(i)}><Trash2 size={18} /></button>
            </div>
          </li>
        ))}
        {!items.length && <li className="card text-center text-gray-500">Belum ada bahan baku.</li>}
      </ul>

      {/* Modal tambah / edit */}
      {editing && (
        <div className={sheet} onClick={() => setEditing(null)}>
          <form onSubmit={save} onClick={(e) => e.stopPropagation()} className={`${panel} space-y-3`}>
            <div className="flex items-center justify-between">
              <h2>{editing === "new" ? "Tambah Bahan" : "Edit Bahan"}</h2>
              <button type="button" aria-label="Tutup" className="icon-btn" onClick={() => setEditing(null)}><X size={20} /></button>
            </div>
            <Field label="Nama bahan"><input required className="input" value={form.name} onChange={set("name")} placeholder="Susu UHT" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Jumlah"><input required type="number" inputMode="decimal" step="any" min="0" className="input" value={form.quantity} onChange={set("quantity")} /></Field>
              <Field label="Satuan"><input required className="input" value={form.unit} onChange={set("unit")} placeholder="Liter" /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tgl. kedaluwarsa"><input required type="date" className="input" value={form.expiryDate} onChange={set("expiryDate")} /></Field>
              <Field label="Stok minimum"><input required type="number" inputMode="decimal" step="any" min="0" className="input" value={form.minStock} onChange={set("minStock")} /></Field>
            </div>
            {showCost && (
              <Field label="Harga beli per satuan (Rp) — hanya terlihat Owner">
                <input required type="number" inputMode="decimal" step="any" min="0" className="input" value={form.costPerUnit} onChange={set("costPerUnit")} />
              </Field>
            )}
            {editing !== "new" && (editing.batchCount ?? 0) > 1 && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Bahan ini punya {editing.batchCount} batch. Mengubah jumlah/tanggal di sini akan menyatukannya jadi satu batch. Gunakan “Detail” untuk menambah batch baru.
              </p>
            )}
            <div className="flex gap-2 pt-2">
              <button type="button" className="btn-ghost flex-1" onClick={() => setEditing(null)}>Batal</button>
              <button type="submit" className="btn-primary flex-1" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
            </div>
          </form>
        </div>
      )}

      {detailId && <DetailModal id={detailId} showCost={showCost} onClose={() => setDetailId(null)} />}
    </div>
  );
}

function DetailModal({ id, showCost, onClose }: { id: string; showCost: boolean; onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [batch, setBatch] = useState({ quantity: "", expiryDate: toDateInput(new Date()) });
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/items/${id}`, { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) return setError(json.error ?? "Gagal memuat");
    setData(json);
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function addBatch(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/items/${id}/batches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: batch.quantity, expiryDate: new Date(batch.expiryDate + "T12:00:00").toISOString() }),
    });
    const json = await res.json();
    if (!res.ok) return toast(json.error ?? "Gagal", "error");
    toast("Batch baru ditambahkan");
    setBatch({ quantity: "", expiryDate: toDateInput(new Date()) });
    setAdding(false);
    await load();
    router.refresh();
  }

  const first = data?.batches[0];
  const firstDays = first ? daysUntil(first.expiryDate) : null;

  return (
    <div className={sheet} onClick={onClose}>
      <div className={`${panel} space-y-4`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2>Detail Bahan</h2>
          <button aria-label="Tutup" className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {error && <p className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
        {!data && !error && <p className="py-6 text-center text-gray-500">Memuat…</p>}

        {data && (
          <>
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-xl font-bold">{data.item.name}</h3>
              <div className="flex flex-wrap justify-end gap-1">{getFlags(data.item).map((f) => <Badge key={f.key} flag={f} />)}</div>
            </div>

            {first && (
              <div className={`flex gap-2 rounded-xl p-3 text-sm ${firstDays! <= WARNING_DAYS ? "bg-amber-50 text-amber-900" : "bg-teal-50 text-teal-900"}`}>
                <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">Gunakan batch ini lebih dulu (FEFO)</p>
                  <p className="text-xs opacity-80">
                    {fmtNum(first.quantity)} {data.item.unit} • kedaluwarsa {fmtDate(first.expiryDate)}
                    {firstDays! < 0 ? " (sudah lewat)" : firstDays === 0 ? " (hari ini)" : ` (H-${firstDays})`}
                  </p>
                </div>
              </div>
            )}

            <dl className="divide-y divide-gray-100 text-sm">
              <Row k="Stok tersedia" v={`${fmtNum(data.item.quantity)} ${data.item.unit}`} />
              <Row k="Kedaluwarsa terdekat" v={fmtDate(data.item.expiryDate)} />
              <Row k="Stok minimum" v={`${fmtNum(data.item.minStock)} ${data.item.unit}`} />
              {showCost && data.stockValue !== null && <Row k="Nilai stok" v={fmtRp(data.stockValue)} />}
            </dl>

            <section>
              <div className="mb-1 flex items-center justify-between">
                <h3 className="font-semibold">Batch stok (urut FEFO)</h3>
                <button className="text-xs font-semibold text-brand" onClick={() => setAdding((v) => !v)}>{adding ? "Batal" : "+ Terima stok baru"}</button>
              </div>
              <ul className="divide-y divide-gray-100 text-sm">
                {data.batches.map((b, idx) => (
                  <li key={b.id} className="flex items-center justify-between py-2">
                    <span>{fmtNum(b.quantity)} {data.item.unit}{idx === 0 && <span className="ml-2 rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-800">Dipakai dulu</span>}</span>
                    <span className="text-gray-500">exp {fmtDate(b.expiryDate)}</span>
                  </li>
                ))}
                {!data.batches.length && <li className="py-2 text-gray-500">Tidak ada stok.</li>}
              </ul>
              {adding && (
                <form onSubmit={addBatch} className="mt-2 flex items-end gap-2">
                  <input required type="number" inputMode="decimal" step="any" min="0" placeholder="Jumlah" className="input" value={batch.quantity} onChange={(e) => setBatch({ ...batch, quantity: e.target.value })} />
                  <input required type="date" className="input" value={batch.expiryDate} onChange={(e) => setBatch({ ...batch, expiryDate: e.target.value })} />
                  <button className="btn-primary" aria-label="Simpan batch"><Plus size={16} /></button>
                </form>
              )}
            </section>

            <section>
              <h3 className="mb-1 font-semibold">Digunakan dalam resep</h3>
              {data.recipes.length ? (
                <ul className="space-y-1 text-sm text-gray-600">
                  {data.recipes.map((r) => <li key={r.menuName}>{r.menuName} • {fmtNum(r.amountUsed)} {data.item.unit} / porsi</li>)}
                </ul>
              ) : <p className="text-sm text-gray-500">Belum dipakai di resep manapun.</p>}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between py-2"><dt className="text-gray-500">{k}</dt><dd className="font-semibold">{v}</dd></div>
);

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-semibold text-gray-600">{label}</span>
      {children}
    </label>
  );
}
