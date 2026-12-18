"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, UserPlus } from "lucide-react";
import { useToast } from "@/components/Toast";
import { ROLES, ROLE_LABEL, type Role } from "@/lib/session-core";

type U = { id: string; name: string; username: string; role: string };
const empty = { name: "", username: "", password: "", role: "kasir" as Role };

export function UsersClient({ users, meId }: { users: U[]; meId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState(empty);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const json = await res.json();
    if (!res.ok) return toast(json.error ?? "Gagal", "error");
    toast("Pengguna ditambahkan");
    setForm(empty);
    router.refresh();
  }

  async function remove(u: U) {
    if (!confirm(`Hapus pengguna "${u.name}"?`)) return;
    const res = await fetch(`/api/users/${u.id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) return toast(json.error ?? "Gagal", "error");
    toast("Pengguna dihapus");
    router.refresh();
  }

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <div className="space-y-4">
      <header>
        <h1>Pengguna</h1>
        <p className="text-gray-500">Kelola akun dan peran akses.</p>
      </header>

      <form onSubmit={add} className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
        <Field label="Nama"><input required className="input" value={form.name} onChange={set("name")} /></Field>
        <Field label="Username"><input required autoCapitalize="none" className="input" value={form.username} onChange={set("username")} /></Field>
        <Field label="Password"><input required type="password" minLength={6} className="input" value={form.password} onChange={set("password")} /></Field>
        <Field label="Peran">
          <select className="input" value={form.role} onChange={set("role")}>
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </Field>
        <button className="btn-primary"><UserPlus size={16} /> Tambah</button>
      </form>

      <div className="card hidden overflow-x-auto !p-0 md:block">
        <table className="w-full min-w-[420px] text-left">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-3 py-2.5">Nama</th><th className="px-3 py-2.5">Username</th>
              <th className="px-3 py-2.5">Peran</th><th className="px-3 py-2.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-gray-100">
                <td className="px-3 py-3 font-semibold">{u.name}{u.id === meId && <span className="ml-2 text-xs text-brand">(Anda)</span>}</td>
                <td className="px-3 py-3">{u.username}</td>
                <td className="px-3 py-3">{ROLE_LABEL[u.role as Role] ?? u.role}</td>
                <td className="px-3 py-3 text-right">
                  <button aria-label={`Hapus ${u.name}`} disabled={u.id === meId} className="icon-btn text-red-600 hover:bg-red-100 disabled:opacity-30" onClick={() => remove(u)}>
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {users.map((u) => (
          <li key={u.id} className="card !p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words font-semibold">
                  {u.name}
                  {u.id === meId && <span className="ml-2 text-xs font-medium text-brand">(Anda)</span>}
                </p>
                <p className="mt-0.5 truncate text-sm text-gray-500">@{u.username}</p>
              </div>
              <button
                aria-label={`Hapus ${u.name}`}
                disabled={u.id === meId}
                className="icon-btn shrink-0 text-red-600 hover:bg-red-100 disabled:opacity-30"
                onClick={() => remove(u)}
              >
                <Trash2 size={16} />
              </button>
            </div>
            <div className="mt-2 border-t border-gray-100 pt-2">
              <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700">
                {ROLE_LABEL[u.role as Role] ?? u.role}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-semibold text-gray-600">{label}</span>
      {children}
    </label>
  );
}
