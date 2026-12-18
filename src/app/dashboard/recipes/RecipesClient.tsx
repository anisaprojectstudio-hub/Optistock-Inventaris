"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { useToast } from "@/components/Toast";
import { fmtNum, fmtRp } from "@/lib/utils";

type Line = { itemId: string; name: string; unit: string; amountUsed: number };
type Menu = { id: string; name: string; price?: number; recipes: Line[] };
type ItemOpt = { id: string; name: string; unit: string };
type Call = (url: string, method: string, body?: unknown, okMsg?: string) => Promise<boolean>;

export function RecipesClient({ menus, items, canEdit }: { menus: Menu[]; items: ItemOpt[]; canEdit: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [newMenu, setNewMenu] = useState({ name: "", price: "" });

  const call: Call = async (url, method, body, okMsg) => {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast(json.error ?? "Gagal", "error");
      return false;
    }
    if (okMsg) toast(okMsg);
    router.refresh();
    return true;
  };

  return (
    <div className="space-y-4">
      <header>
        <h1>Resep Menu</h1>
        <p className="text-gray-500">{canEdit ? "Kelola menu, harga jual, dan komposisi bahan per porsi." : "Komposisi bahan per porsi (hanya lihat)."}</p>
      </header>

      {canEdit && (
        <form
          className="card flex flex-wrap items-end gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await call("/api/menus", "POST", newMenu, "Menu ditambahkan")) setNewMenu({ name: "", price: "" });
          }}
        >
          <label className="min-w-[160px] flex-1 space-y-1">
            <span className="text-xs font-semibold text-gray-600">Menu baru</span>
            <input required className="input" placeholder="Latte" value={newMenu.name} onChange={(e) => setNewMenu({ ...newMenu, name: e.target.value })} />
          </label>
          <label className="w-36 space-y-1">
            <span className="text-xs font-semibold text-gray-600">Harga (Rp)</span>
            <input required type="number" min="0" className="input" value={newMenu.price} onChange={(e) => setNewMenu({ ...newMenu, price: e.target.value })} />
          </label>
          <button className="btn-primary"><Plus size={16} /> Tambah</button>
        </form>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {menus.map((m) => (
          <MenuCard key={m.id} menu={m} items={items} canEdit={canEdit} call={call} />
        ))}
      </div>
      {!menus.length && <p className="card text-center text-gray-500">Belum ada menu.</p>}
    </div>
  );
}

function MenuCard({ menu, items, canEdit, call }: { menu: Menu; items: ItemOpt[]; canEdit: boolean; call: Call }) {
  const [line, setLine] = useState({ itemId: "", amountUsed: "" });
  const unit = items.find((i) => i.id === line.itemId)?.unit;

  return (
    <div className="card space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2>{menu.name}</h2>
          {menu.price !== undefined && <p className="font-semibold text-brand">{fmtRp(menu.price)}</p>}
        </div>
        {canEdit && (
          <button
            aria-label={`Hapus menu ${menu.name}`}
            className="icon-btn text-red-600 hover:bg-red-100"
            onClick={() => confirm(`Hapus menu "${menu.name}"? Riwayat transaksi tetap tersimpan.`) && call(`/api/menus/${menu.id}`, "DELETE", undefined, "Menu dihapus")}
          >
            <Trash2 size={18} />
          </button>
        )}
      </div>

      <ul className="divide-y divide-gray-100">
        {menu.recipes.map((r) => (
          <li key={r.itemId} className="flex items-center justify-between py-1.5">
            <span>{r.name}</span>
            <span className="flex items-center gap-1 text-gray-600">
              {fmtNum(r.amountUsed)} {r.unit}
              {canEdit && (
                <button
                  aria-label={`Hapus ${r.name} dari resep`}
                  className="icon-btn text-red-600 hover:bg-red-100"
                  onClick={() => call("/api/recipes", "DELETE", { menuId: menu.id, itemId: r.itemId })}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </span>
          </li>
        ))}
        {!menu.recipes.length && <li className="py-2 text-gray-500">Belum ada bahan.</li>}
      </ul>

      {canEdit && (
        <form
          className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 sm:flex"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await call("/api/recipes", "POST", { menuId: menu.id, ...line }, "Resep diperbarui")) setLine({ itemId: "", amountUsed: "" });
          }}
        >
          <select required className="input col-span-2 min-w-0 sm:flex-1" value={line.itemId} onChange={(e) => setLine({ ...line, itemId: e.target.value })}>
            <option value="">Pilih bahan…</option>
            {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
          </select>
          <input
            required type="number" step="any" min="0" placeholder={unit ?? "Jumlah"} className="input min-w-0 !w-auto sm:!w-24"
            value={line.amountUsed} onChange={(e) => setLine({ ...line, amountUsed: e.target.value })}
          />
          <button className="btn-primary" aria-label="Tambah bahan"><Plus size={16} /></button>
        </form>
      )}
    </div>
  );
}
