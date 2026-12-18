[![Build Status](https://img.shields.io/badge/build-passing-brightgreen)](https://github.com/rafienterprize/KantinPay)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.4.6-black)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org)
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

## Tentang KantinPay

**KantinPay** adalah ekosistem pembayaran digital tertutup (*closed-loop payment system*) yang dirancang khusus untuk lingkungan koperasi dan UMKM kantin sekolah di **SMK Negeri 7 Semarang**. Sistem ini mendukung pembayaran cepat bebas biaya admin melalui **Portal Website** maupun **Bot WhatsApp Official**, dilengkapi fasilitas talangan darurat **PayLater tanpa bunga**, sistem setoran tunai **Ketua Kelas / Koordinator Guru**, hingga **pencairan harian (settlement)** otomatis dengan **Invoice PDF**.

---

## Plugin, Library & Teknologi yang Digunakan

### 1. Framework & Antarmuka Utama
| Teknologi / Library | Fungsi di KantinPay |
| :--- | :--- |
| **Next.js 16 (App Router)** | Arsitektur full-stack (Frontend + REST API & Webhook Backend dalam satu repository) |
| **React 19 & TypeScript 5** | Pembangunan komponen UI reaktif dengan keamanan tipe data penuh |
| **Tailwind CSS 4** | Styling responsif modern (Desktop, Tablet, & Mobile) |
| **Lucide React** | Paket ikonografi minimalis dan konsisten di seluruh portal |
| **clsx & tailwind-merge** | Pengelolaan class Tailwind dinamis tanpa konflik |

### 2. Animasi, Scroll & Visual Interaktif 3D
| Plugin / Library | Fungsi di KantinPay |
| :--- | :--- |
| **Lenis (`lenis`)** | *Smooth scroll* halus pada halaman landing page dengan sinkronisasi navigasi |
| **GSAP (`gsap`)** | Animasi *scroll-triggered* dan transisi berbasis *timeline* pada landing page |
| **Motion (`motion` / Framer Motion)** | Animasi pegas (*spring*), perpindahan tab navbar lengkung mobile, transisi halaman, & slider kantin |
| **Rive (`@rive-app/react-canvas`)** | Maskot animasi interaktif (*Auth Teddy*) di halaman Login yang merespons ketikan email, kata sandi, dan status login |
| **Three.js (`three`)** | Render objek 3D perangkat smartphone interaktif pada bagian Hero Landing Page |
| **Vanta.js (`vanta`)** | Latar belakang awan interaktif berbasis WebGL pada Hero Landing Page |

### 3. Database, Keamanan & Pembuatan Dokumen
| Plugin / Library | Fungsi di KantinPay |
| :--- | :--- |
| **Neon PostgreSQL (`@neondatabase/serverless`)** | Database cloud serverless dengan tabel terpisah untuk transaksi dan sesi Bot WhatsApp |
| **Drizzle ORM (`drizzle-orm`)** | Skema dan pengelolaan basis data PostgreSQL terstruktur |
| **Jose (`jose`) & Bcryptjs (`bcryptjs`)** | Autentikasi sesi berbasis JWT & enkripsi kata sandi (*password hashing*) |
| **Cloudflare Turnstile** | Verifikasi anti-bot pada form login untuk mencegah *brute-force* otomatis |
| **pdf-lib (`pdf-lib`)** | Generasi otomatis file **Invoice PDF** resmi untuk setiap pencairan dana kantin |
| **ExcelJS (`exceljs`) & SheetJS (`xlsx`)** | Dukungan pengolahan dan ekspor laporan data koperasi |

---

## Arsitektur & Fitur Utama

1. **Landing Page Publik (`/`)**:
   - *Floating Pill Navbar* responsif dengan *smooth scroll* (Lenis), Hero 3D interaktif (Three.js + Vanta.js), pratinjau *Buku Besar Koperasi* realtime (bebas ekspos privasi omset, dengan slider maks. 3 kantin), pratinjau Bot WhatsApp, FAQ interaktif, serta halaman resmi **Privasi**, **Ketentuan**, dan **Legal**.

2. **Halaman Autentikasi (`/login`)**:
   - Tata letak 2 kolom dengan maskot interaktif **Rive Auth Teddy**, mendukung login menggunakan **Email atau Nomor WhatsApp**, fitur *Ingat Saya*, verifikasi **Cloudflare Turnstile**, serta *auto-redirect* sesuai peran akun (Admin, Siswa, Guru, atau Kantin).

3. **Dashboard Admin Koperasi (`/admin`)**:
   - **Beranda**: 4 kartu KPI finansial realtime, 3 kartu Aksi Cepat, dan Grafik Aktivitas transaksi per jam istirahat (`Hari Ini` / `Minggu Ini`).
   - **Data Siswa & Data Guru**: Pendaftaran akun baru (otomatis kirim sambutan Bot WA), Top-Up tunai koperasi, kartu peringatan merah **Saldo Dibekukan** dengan tombol **Buka Bekuan Saldo** khusus Admin, serta edit/hapus akun.
   - **Data Per Kelas**: Monitoring tagihan setoran tunai Ketua Kelas (tenggat 1×24 jam) dan pelunasan kas kelas.
   - **PayLater**: Pengelolaan PayLater terpisah per grup (**PayLater Guru** di atas, **PayLater Siswa** di bawah), pengaturan limit & masa jeda global, pencatatan cicilan/pelunasan, serta penyesuaian batas hari per pengguna.
   - **Data Kantin**: Manajemen tenant kantin dengan toggle *Box / List view* dan tombol *Invite Vendor WA*.
   - **Rekap Pencairan (Settlement)**: Pencairan omset harian kantin yang otomatis me-reset saldo pending dan mengirimkan **Invoice PDF** langsung ke WhatsApp pemilik kantin.

4. **Portal Siswa & Ketua Kelas (`/student`)**:
   - Statistik saldo & transaksi kelas realtime, **Bayar Kantin** lewat website dengan deteksi otomatis saldo kurang (pop-up pilihan **PayLater** atau **Top Up**), fitur **Mode Privasi Saldo & Transaksi** timbal balik, serta fitur **Top-Up Teman Sekelas** khusus Ketua Kelas.

5. **Portal Guru & Koordinator (`/teacher`)**:
   - Tampilan dan kelengkapan setara Portal Siswa: **Bayar Kantin** dengan dukungan **PayLater**, **Mode Privasi Saldo**, sinkronisasi realtime, serta fitur **Top-Up Rekan Guru** khusus Koordinator Jurusan.

6. **Portal Kantin / Merchant (`/merchant`)**:
   - Monitoring omset harian/mingguan/bulanan realtime, pengaturan jam operasional & status Buka/Tutup manual, tombol *toggle* Notifikasi WhatsApp, riwayat pembeli lengkap, dan riwayat pencairan dana beserta unduh **Invoice PDF**.

7. **Bot WhatsApp Official (`/api/bot/webhook`)**:
   - Mendukung pembayaran langsung via chat (`BAYAR`), cek `SALDO`, cek `TAGIHAN` PayLater, `RIWAYAT`, `TOPUP` Ketua Kelas/Koordinator, `RESET` kata sandi mandiri, serta perintah khusus pedagang (`OMSET`, `NOTIF ON/OFF`, `INVOICE` PDF).
   - Sesi percakapan disimpan di tabel PostgreSQL terisolasi per nomor HP dan dilengkapi proteksi sesi aktif (*pilih batalkan atau lanjutkan proses sebelumnya*).

---

## Keamanan Sistem

- **Middleware Rate Limiter 3-Tier (`src/proxy.ts` & `src/lib/security/rate-limiter.ts`)**:
  - Login (`/api/auth/login`): maksimal **10 permintaan/menit** per IP.
  - Endpoint Finansial (bayar, top-up, PayLater, pencairan): maksimal **20 permintaan/menit** per IP.
  - Endpoint API Umum (`/api/*`): maksimal **300 permintaan/menit** per IP.
- **Role-Based Access Control (RBAC)** di level middleware untuk mencegah akses lintas peran.
- **Brute-Force Lockout**, **Cloudflare Turnstile**, **Bcrypt Password Hashing**, dan **Security Headers** (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`).

---

## Identitas Visual & Tipografi

- **Palet Warna Utama**:
  - `Primary Blue`: `#5CC0F7`
  - `Sky Accent`: `#0284C7`
  - `Soft Blue`: `#D6EFFF`
  - `White`: `#FFFFFF`
- **Tipografi**:
  - Judul & Navigasi: **Fredoka** (Google Fonts)
  - Isi & Formulir: **Balsamiq Sans** (Google Fonts)

---

## Cara Menjalankan Secara Lokal

1. **Instalasi Dependensi**:
   ```bash
   npm install
   ```

2. **Konfigurasi Environment**:
   Salin `.env.example` menjadi `.env.local` dan lengkapi variabel lingkungan (`DATABASE_URL` Neon PostgreSQL, `JWT_SECRET`, serta kunci Cloudflare Turnstile & WhatsApp Gateway jika diperlukan).

3. **Jalankan Mode Pengembangan**:
   ```bash
   npm run dev
   ```
   Aplikasi dapat diakses di `http://localhost:3000`.

4. **Build Produksi**:
   ```bash
   npm run build
   npm run start
   ```

---

## Lisensi

> Dikembangkan oleh Tim SIJA — **SMK Negeri 7 Semarang**

Proyek ini menggunakan lisensi MIT. Lihat file [LICENSE](LICENSE) untuk informasi selengkapnya.

Copyright © 2026 KantinPay. All rights reserved.
