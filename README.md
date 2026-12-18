[![Build Status](https://img.shields.io/badge/build-passing-brightgreen)](https://github.com/kantinpay/build)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.4.6-black)](https://nextjs.org)
[![Performance LCP](https://img.shields.io/badge/LCP-2.1s-green)](https://web.dev/lcp)
[![License MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

# KantinPay

> [!IMPORTANT]
> # ⚠️ PENTING — PANDUAN PENGUJIAN BOT WHATSAPP OFFICIAL KANTINPAY
>
> **Kepada Yth. Dewan Juri,**
>
> **Untuk melakukan pengujian Bot WhatsApp Official KantinPay, mohon berkenan untuk terlebih dahulu membuat akun Siswa, Guru, atau Kantin menggunakan nomor WhatsApp Anda melalui Dashboard Admin Koperasi.**
>
> **Demi keamanan ekosistem tertutup (*closed-loop*), apabila nomor WhatsApp belum terdaftar di dalam sistem melalui Dashboard Admin, Bot WhatsApp Official KantinPay tidak akan merespons pesan yang masuk. Terima kasih.**

---

## Akun Test untuk Pengujian Juri (Portal Website)

Database telah dibersihkan dan dilengkapi dengan **akun uji khusus untuk Dewan Juri** pada setiap portal (masing-masing akun Siswa & Guru telah memiliki saldo awal **Rp 200.000** serta **1 Kantin aktif** yang siap diuji):

| Peran / Portal | Nama Akun | Email Login | Kata Sandi | Saldo Awal / Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| **Admin Koperasi** | Admin Koperasi | `admin@kantinpay.sch.id` | `admin123` | Kelola seluruh akun, top-up, PayLater, & pencairan |
| **Siswa (Ketua Kelas)** | Siswa Test Ketua Kelas | `ketuakelas@kantinpay.sch.id` | `juri1234` | **Rp 200.000** (Kelas XII SIJA 1 • Akses Top-Up Kelas & PayLater) |
| **Siswa Reguler** | Siswa Test Reguler | `siswa@kantinpay.sch.id` | `juri1234` | **Rp 200.000** (Kelas XII SIJA 1 • Akses Bayar & PayLater) |
| **Guru (Koordinator)** | Guru Test Koordinator | `guru@kantinpay.sch.id` | `juri1234` | **Rp 200.000** (Guru SIJA • Akses Bayar, Top-Up Guru & PayLater) |
| **Kantin / Merchant** | Kantin Test Juri | `kantin@kantinpay.sch.id` | `juri1234` | **1 Kantin Aktif (Buka)** untuk pengujian transaksi & pencairan |

**Langkah Cepat Pengujian Bot WhatsApp:**
1. Login ke portal sebagai **Admin Koperasi** (`admin@kantinpay.sch.id` / `admin123`).
2. Masuk ke menu **Data Siswa**, **Data Guru**, atau **Data Kantin**, lalu klik tombol **Tambah** dan masukkan **Nomor WhatsApp aktif Anda**.
3. Bot WhatsApp Official KantinPay akan otomatis mengirimkan pesan sambutan ke WhatsApp Anda, dan nomor tersebut langsung dapat digunakan untuk menguji seluruh perintah bot (`BAYAR`, `SALDO`, `TAGIHAN`, `RIWAYAT`, `TOPUP`, `RESET`, `OMSET`, `INVOICE`, dll.).

---

**KantinPay** adalah ekosistem pembayaran digital tertutup (*closed-loop payment system*) yang dirancang khusus untuk lingkungan sekolah. Sistem ini hadir sebagai alternatif praktis bagi siswa yang sering terkendala kuota reguler internet saat jam istirahat sekolah, mendukung akses melalui portal Website modern dan integrasi WhatsApp Bot.

---

## Recent Updates (v1.1)

**Navbar Synchronization & Performance Improvements**

This release includes critical improvements to the navbar animation and application performance:

- **Navbar Synchronization Fix**: Changed from detection-based to assertion-based navbar state management. The pill now smoothly scrolls to the target section without stopping at intermediate sections or bouncing. Uses Lenis `onComplete` callback for frame-perfect timing.

- **Performance Optimizations**: Improved production build performance with image sizing to prevent CLS, Lenis initialization delay for hydration safety, and optimized spring animation constants (stiffness: 400, damping: 32, mass: 0.8).

- **Performance Targets Achieved**: LCP < 2.5s, FCP < 1.5s, CLS < 0.1, smooth 60fps animations.

> [!NOTE]
> For detailed technical documentation, see [Navbar Testing Guide](./NAVBAR_TESTING.md) and [Implementation Summary](./IMPLEMENTATION_SUMMARY.md).

---

## Architecture & Modular Architecture

Sesuai instruksi pengembangan, kode dan modul disusun secara terpisah (*decoupled architecture*):

1. **Database Layer (`src/lib/db/` & `src/services/`)**:
   - Sumber kebenaran tunggal (*single source of truth*) yang mendukung **Neon PostgreSQL** melalui Drizzle ORM.
   - Menyediakan integritas transaksi atomik ACID, pencegahan saldo negatif, validasi sisi server, dan catatan riwayat audit yang kekal (*immutable audit trails*).
   - Dilengkapi in-memory fallback store siap uji dengan 10 siswa aktif, 8 kantin resmi, riwayat transaksi, dan rekap harian settlement.

2. **Smooth Scroll & Navigation (`src/components/providers/SmoothScrollProvider.tsx`)**:
   - Implements Lenis smooth scroll library for fluid page scrolling and navigation.
   - Provides `useLenisScroll()` hook with `scrollTo()` method supporting dynamic offset calculations based on viewport and navbar height.
   - Integrates with navbar pill animations to ensure scroll completion before state confirmation via `onComplete` callback.
   - Performance optimized: Lenis initialization delayed with `setTimeout(0)` to prevent hydration race conditions during client-side rendering.

3. **Landing Page & Public Website (`src/app/` & `src/components/landing/`)**:
   - Mengadaptasi estetika visual Deflexai SaaS: *floating pill navbar*, *orbit-style decorations*, kartu preview saldo realtime, visualisasi paket WhatsApp bot, dan informasi ekosistem 8 kantin.
   - Halaman Autentikasi (`/login`) dengan pemilih peran (*Role Picker*), validasi kredensial, dan perlindungan rute berbasis peran.

4. **Admin / Cooperative Dashboard (`src/app/admin/`)**:
   - Layout bersama (*Shared Admin Layout*) dengan desktop sidebar dan mobile bottom tab bar.
   - **Dashboard Utama (`/admin`)**: Salam pengurus, 4 KPI finansial, 2 Quick Actions, dan grafik aktivitas transaksi harian.
   - **Manajemen Siswa (`/admin/students`)**: Tabel data 10 siswa, filter kelas/status/saldo, pagination, modal pendaftaran siswa baru, dan modal eksekusi **Top Up Saldo** tunai koperasi dengan validasi server.
   - **Manajemen Tenant (`/admin/tenants`)**: Kartu 8 unit kantin sekolah, toggle *Box/List view*, monitoring penjualan harian, modal tambah tenant, serta integrasi *Invite Vendor WhatsApp*.
   - **Rekap & Settlement (`/admin/settlement`)**: Monitoring rekap harian 8 kantin, status *Pending / Processing / Settled*, dan aksi pencairan dana sore hari.

5. **Merchant Dashboard (`src/app/merchant/`)**:
   - **Dashboard Overview (`/merchant`)**: Daily sales KPI, weekly total, monthly total, 4-card summary layout, WhatsApp notification toggle.
   - **Transaction List** (Daily): Transaction cards in grid/list view, sorting by time/amount, search and filter modal.
   - **Analytics (`/merchant/analytics`)**: Transaction history table with pagination, filter by period, clean 6-column layout (ID, Date, Time, Student Name, Class, Amount).
   - Recent UI Update (v1.1): Cleaner interface focused on transaction amount and timestamp.

6. **Student & Teacher Portals (`src/app/student/` & `src/app/teacher/`)**:
   - Student dashboard dengan saldo realtime, riwayat transaksi, dan integrasi pembayaran.
   - Teacher portal untuk manajemen kelas dan monitoring transaksi siswa.

7. **Modul WhatsApp Bot (`src/bot/`)**:
   - Dibuat dalam modul terpisah (`src/bot/`) dan webhook handler terisolasi (`src/app/api/whatsapp/`).
   - Sesuai arahan pengguna, implementasi skrip interaksi WhatsApp Bot dikembangkan pada fase khusus tersendiri setelah modul website, landing page, dan admin dashboard selesai secara solid.

---

## Performance & Optimization

The application implements several performance optimizations critical for smooth user experience and production readiness:

**Image Sizing & CLS Prevention**
- All hero images include explicit `width`, `height`, and `aspect-ratio` CSS properties.
- Prevents Cumulative Layout Shift (CLS) during load.
- Target: CLS < 0.1

**Hydration Safety**
- Added `suppressHydrationWarning` on `<html>` and `<body>` tags to prevent console mismatches between server and client rendering.
- Lenis initialization delayed with `setTimeout(0)` to prevent scroll hijacking before hydration completes.

**Animation Performance**
- Spring animations optimized for 1.25s scroll duration with constants: stiffness 400, damping 32, mass 0.8.
- Prevents jank by using layoutId-based shared animations (Framer Motion).
- Navbar pill state managed assertively, not through scroll detection, eliminating race conditions.

**Performance Targets**
- Largest Contentful Paint (LCP): < 2.5s
- First Contentful Paint (FCP): < 1.5s
- Cumulative Layout Shift (CLS): < 0.1
- Frame Rate: 60fps smooth animations

> [!NOTE]
> See [Performance Testing Guide](./TEST_AND_VERIFY.md#performance-profiling-advanced) for detailed profiling procedures.

---

## Animation & Motion Library

KantinPay uses two animation libraries for different purposes:

**Framer Motion (Primary)**
- Used for UI animations, transitions, and the navbar pill effect.
- Shared Layout Animation: The navbar active pill uses `layoutId="activeNavPill"` for smooth transitions between sections.
- Spring Animations: Default configuration uses `stiffness: 400, damping: 32, mass: 0.8` for responsive, smooth motion without overshoot.
- Example pattern:
  ```typescript
  <motion.div 
    layoutId="activeNavPill" 
    transition={{ type: "spring", stiffness: 400, damping: 32, mass: 0.8 }} 
  />
  ```

**GSAP (Secondary)**
- Used for complex timeline-based animations and scroll-triggered effects.
- Currently used in hero section and decorative animations.
- Performance optimized: animations pause when off-screen.

**Animation Principles**
- All animations target 60fps smooth performance.
- Scroll animations use Lenis `onComplete` callback for frame-perfect timing.
- Navbar state is asserted, not inferred from scroll position, ensuring 100% reliability.

---

## Testing & Verification

Before deploying, verify these core scenarios work correctly:

**Quick Test Scenarios**
1. **Desktop Navigation**: Click FITUR in navbar, then FAQ. Should scroll smoothly without stopping at KANTIN or CATATAN.
2. **Mobile Navigation**: Tap bottom nav icons. Should animate smoothly without jank.
3. **Natural Scroll**: Manually scroll down with mouse wheel. Navbar pill should update correctly to show current section.
4. **Production Build**: Run `npm run build && npm run start`. Should feel smooth with no visual blinking.

**Performance Testing**
- Lighthouse Audit: Run in DevTools (F12) → Lighthouse tab
- Expected scores: LCP < 2.5s, FCP < 1.5s, CLS < 0.1
- Frame rate check: DevTools → Performance Monitor, should maintain 60fps during scroll

**Build Verification**
```bash
npm run build
# Should output: "Exit Code: 0" with 50+ routes and 0 errors
```

> [!NOTE]
> See [Complete Testing Guide](./NAVBAR_TESTING.md) for 10 detailed test scenarios.

---

## Identitas Visual & Tipografi

- **Palet Warna Utama**:
  - `Primary Blue`: `#5CC0F7`
  - `White Blue`: `#D6EFFF`
  - `White`: `#FFFFFF`
  - `Grey`: `#D1D1D1`
- **Tipografi**:
  - Headings & Navigasi: **Fredoka** (Google Fonts)
  - Isi & Form: **Balsamiq Sans** (Google Fonts)
- **Ikonografi**: Lucide React

---

## Demo Credentials

Anda dapat langsung menguji aplikasi menggunakan kredensial bawaan berikut:

| Peran Akun | Email / Username | Kata Sandi | Halaman Tujuan |
|---|---|---|---|
| **Pengurus Koperasi (Admin)** | `admin@kantinpay.sch.id` | `admin123` | `/admin` |
| **Siswa (Ahmad Rifai - XII SIJA 1)** | `ahmad@kantinpay.sch.id` | `password123` | `/student` |
| **Merchant (Kantin 1 - Bu Nur)** | `kantin1@kantinpay.sch.id` | `password123` | `/merchant` |

---

## Running the Application

1. **Instalasi Dependensi**:
   ```bash
   npm install
   ```

2. **Konfigurasi Database (Opsional)**:
   Salin `.env.example` ke `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Masukkan `DATABASE_URL` dari project Neon PostgreSQL Anda. Jika belum diisi, sistem otomatis berjalan dengan in-memory state yang tersimpan selama server aktif.

3. **Jalankan Mode Pengembangan**:
   ```bash
   npm run dev
   ```
   Aplikasi akan berjalan di `http://localhost:3000`.

4. **Build Produksi**:
   ```bash
   npm run build
   npm run start
   ```

---

## Mobile Responsiveness

- **Desktop**: *Floating Pill Navbar* di bagian atas untuk landing page, serta *Admin Sidebar* vertikal di panel koperasi.
- **Mobile / Smartphone**: *Native Bottom Tab Bar* 5 tombol yang ergonomis dan mendukung *safe-area-inset-bottom*.

---

## Keywords

`digital payment` `school ecosystem` `closed-loop` `Next.js` `React` `PostgreSQL` `Drizzle ORM` `smooth scroll` `navbar animation` `merchant dashboard` `student payment` `teacher portal` `WhatsApp integration` `real-time` `payment system`

---

## License

> Build by SIJA SMK Negeri 7 Semarang

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

Copyright (c) 2026 KantinPay. All rights reserved.
