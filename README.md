# Optistock v2.1

Smart Inventory & Expiry Management untuk UMKM F&B — Next.js (App Router) + Prisma/SQLite + Tailwind. 100% lokal, tanpa layanan cloud.

## Menjalankan

```bash
npm install
npm run db:reset     # membuat ulang prisma/dev.db + seed (WAJIB setelah update dari v1: skema berubah)
npm run dev          # http://localhost:3000
```

Untuk LAN: `npm run dev -- -H 0.0.0.0` lalu buka `http://<IP-laptop>:3000` dari HP.
Isi `AUTH_SECRET` di `.env` dengan string acak sendiri.

## Yang baru di v2.1 (hanya penambahan)

- **Login per peran** (Pemilik/Kasir/Dapur/Gudang) → `/beranda`, `/pos`, `/dapur`, `/inventori-gudang` (alias yang diteruskan ke `/dashboard/*`).
- **Dasbor**: grafik Penjualan vs Stok Terpakai (Recharts, 7 hari, `GET /api/analytics/weekly`) + panel _Perlu Perhatian_ (`GET /api/alerts`).
- **POS**: keranjang, Dine-in/Takeaway, catatan pesanan, checkout `POST /api/checkout`; tombol ⚡ jual cepat lama tetap ada.
- **Dapur** (`/dashboard/dapur`): antrean real-time (polling 3 detik), tombol _Selesai_.
- **FEFO**: tabel `StockBatch`; penjualan menggunakan stok layak pakai dari batch yang paling cepat kedaluwarsa dan menolak stok kedaluwarsa atau jumlah resep yang tidak mencukupi. Opname tetap dapat mengurangi stok kedaluwarsa. Modal _Detail_ bahan menampilkan batch, notifikasi FEFO, dan nilai stok (Owner).
- **Opname**: Stok Sistem vs Fisik, selisih otomatis, lokasi gudang + catatan; audit trail di tabel `stock_adjustments`.
- **Layout**: sidebar hanya ≥1024px, kontainer `max-w-screen-xl`, input 16px, viewport tanpa zoom, tabel → kartu di <768px, navigasi mobile menampilkan 4 pintasan + menu _Lainnya_, keranjang POS bottom sheet (swipe) di bawah 1024px.
- Opsional: taruh foto di `public/login-hero.jpg` untuk panel kiri halaman login.

Setelah update dari v2.0 jalankan `npm install` (ada Recharts) lalu `npm run db:reset` (ada tabel baru).

## Akun demo

| Peran           | Username | Password  |
| --------------- | -------- | --------- |
| Owner           | owner    | owner123  |
| Staff Gudang    | gudang   | gudang123 |
| Kasir / Barista | kasir    | kasir123  |
| Kitchen / Dapur | dapur    | dapur123  |

## Matriks akses (RBAC)

| Halaman                        |      Owner      |          Gudang          |   Kasir    |    Dapur     |
| ------------------------------ | :-------------: | :----------------------: | :--------: | :----------: |
| `/dashboard` Dasbor analitik   |        ✔        |                          |            |              |
| `/dashboard/inventory`         | ✔ (+harga beli) | ✔ (tanpa data finansial) |            |              |
| `/dashboard/pos`               |        ✔        |                          |     ✔      |              |
| `/dashboard/transactions`      |     ✔ semua     |                          | ✔ miliknya |              |
| `/dashboard/dapur`             |        ✔        |                          |            |      ✔       |
| `/dashboard/opname`            |        ✔        |            ✔             |            |      ✔       |
| `/dashboard/recipes`           |     ✔ edit      |                          |            | ✔ lihat saja |
| `/dashboard/reports` Laba/Rugi |        ✔        |                          |            |              |
| `/dashboard/users`             |        ✔        |                          |            |              |

Akses dijaga di tiga lapis: middleware (redirect ke halaman utama peran), render UI, dan setiap API route.

## Checklist UAT (SRS bagian 6)

- [ ] **RBAC**: login `kasir`, ketik `/dashboard/inventory` di address bar → otomatis ke `/dashboard/pos`.
- [ ] **Auto-Deduct**: login `kasir` di HP, jual "Kopi Susu Gula Aren"; di laptop (Owner) buka Inventory/Dasbor → Susu UHT −0,2 L, Biji Kopi −0,018 Kg, Gula Aren −0,02 L (halaman menyegarkan sendiri tiap 5 detik).
- [ ] **Responsif**: DevTools → 375×812. Navigasi jadi bottom tab bar, tabel scroll horizontal, tombol ≥ 44×44 px. Lebar ≥ 768 px → sidebar kiri.
- [ ] **Peringatan kedaluwarsa**: login `owner` → Susu UHT (H-2) berbadge kuning + toast kuning "1 Item hampir kedaluwarsa"; Roti Tawar berbadge merah (sudah kedaluwarsa).
- [ ] **Kitchen real-time**: login `kasir` di HP → bayar 1 pesanan dengan catatan "tanpa es"; di layar `dapur` pesanan muncul < 5 detik tanpa refresh, klik _Selesai_ → pindah ke "Selesai hari ini".
- [ ] **FEFO**: Susu UHT punya 2 batch (H-2 dan H-12). Jual Kopi Susu → batch H-2 berkurang lebih dulu (cek di Inventory → Detail).
- [ ] **Audit opname**: login `gudang`, ubah satu stok fisik + isi catatan → muncul di _Riwayat Penyesuaian Stok_ (waktu, petugas, lokasi, selisih, catatan).
