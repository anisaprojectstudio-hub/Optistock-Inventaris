"use client";
import { useState } from "react";
import { ChefHat, LogIn, PackageCheck, Shield, ShoppingBag, Warehouse, Crown } from "lucide-react";
import { ROLE_SHORT, type Role } from "@/lib/session-core";

// Akun demo untuk presentasi lokal: memilih peran mengisi kredensial otomatis.
// HAPUS `pw` dan pengisian otomatis ini jika aplikasi dipakai sungguhan.
const ROLE_OPTIONS: { role: Role; username: string; pw: string; icon: typeof Crown }[] = [
  { role: "owner", username: "owner", pw: "owner123", icon: Crown },
  { role: "kasir", username: "kasir", pw: "kasir123", icon: ShoppingBag },
  { role: "dapur", username: "dapur", pw: "dapur123", icon: ChefHat },
  { role: "gudang", username: "gudang", pw: "gudang123", icon: Warehouse },
];

export function LoginForm() {
  const [role, setRole] = useState<Role | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function pick(o: (typeof ROLE_OPTIONS)[number]) {
    setRole(o.role);
    setUsername(o.username);
    setPassword(o.pw);
    setError("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!role) return setError("Pilih peran Anda terlebih dahulu");
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, role }),
    });
    const json = await res.json();
    if (!res.ok) {
      setBusy(false);
      return setError(json.error ?? "Gagal masuk");
    }
    // Routing otomatis per peran: /beranda, /pos, /dapur, /inventori-gudang
    window.location.assign(json.home);
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-teal-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-2 text-xl font-bold"><PackageCheck /> Optistock</div>
        <div>
          <h2 className="text-4xl font-bold leading-tight">Stok terkendali.<br />Kopi tetap mengalir.</h2>
          <p className="mt-4 max-w-md text-teal-100">Dari transaksi pertama hingga stok terakhir, kelola operasional kafe dalam satu tempat.</p>
          <div
            aria-hidden="true"
            className="mt-8 aspect-[16/9] max-w-xl rounded-2xl bg-cover bg-center"
            style={{ backgroundImage: "url(/login-hero.svg), linear-gradient(135deg,#0f766e,#164e63 60%,#92400e)" }}
          />
        </div>
        <p className="text-xs tracking-wide text-teal-200">OPTISTOCK — SMART INVENTORY, SIMPLIFIED.</p>
      </aside>

      <section className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm space-y-5">
          <div className="text-center lg:text-left">
            <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-brand text-white lg:hidden"><PackageCheck size={30} /></div>
            <h1 className="text-brand lg:text-gray-900">Selamat datang kembali</h1>
            <p className="text-gray-500">Pilih peran, lalu masuk untuk mulai bekerja.</p>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Masuk sebagai</p>
            <div className="grid grid-cols-2 gap-2">
              {ROLE_OPTIONS.map((o) => {
                const on = role === o.role;
                return (
                  <button
                    key={o.role}
                    type="button"
                    aria-pressed={on}
                    onClick={() => pick(o)}
                    className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition ${
                      on ? "border-brand bg-brand text-white" : "border-brand/40 bg-white text-brand hover:bg-brand-light"
                    }`}
                  >
                    <o.icon size={18} /> {ROLE_SHORT[o.role]}
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={submit} className="card space-y-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-gray-600">Username</span>
              <input className="input" autoCapitalize="none" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-gray-600">Password</span>
              <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
            <button className="btn-primary w-full" disabled={busy}><LogIn size={16} /> {busy ? "Memeriksa…" : role ? `Masuk sebagai ${ROLE_SHORT[role]}` : "Masuk"}</button>
          </form>

          <p className="flex items-center justify-center gap-1.5 text-xs text-gray-500"><Shield size={14} /> Akses aman sesuai tanggung jawab Anda</p>
        </div>
      </section>
    </div>
  );
}
