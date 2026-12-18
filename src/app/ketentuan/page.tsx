import React from "react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export const metadata = {
  title: "Syarat & Ketentuan | KantinPay",
  description: "Syarat dan ketentuan penggunaan layanan ekosistem pembayaran digital KantinPay.",
};

export default function KetentuanPage() {
  return (
    <LegalPageShell
      activeTab="ketentuan"
      badge="Aturan Layanan"
      title="Syarat & Ketentuan Penggunaan"
      subtitle="Ketentuan operasional bagi Siswa, Guru, Ketua Kelas, Koordinator, dan Mitra Kantin dalam menggunakan platform KantinPay."
      updatedAt="18 Desember 2026"
    >
      <section className="space-y-2">
        <h2 className="font-heading font-bold text-base text-slate-900">
          1. Ekosistem Tertutup (Closed-Loop)
        </h2>
        <p>
          KantinPay adalah sistem pembayaran digital tertutup khusus lingkungan sekolah. Pendaftaran akun dilakukan secara terpusat oleh Admin Koperasi Sekolah untuk memastikan validitas identitas (NIS/NIP) serta mencegah penyalahgunaan akun fiktif.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading font-bold text-base text-slate-900">
          2. Saldo &amp; Mekanisme Top-Up
        </h2>
        <p>
          Saldo digital KantinPay bernilai setara 1:1 dengan Rupiah (Rp) tanpa biaya administrasi. Pengisian saldo dilakukan secara tunai melalui Loket Koperasi Sekolah, Ketua Kelas (dengan tenggat setoran 1×24 jam ke koperasi), atau Koordinator Guru.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading font-bold text-base text-slate-900">
          3. Ketentuan Fasilitas PayLater
        </h2>
        <p>
          Fasilitas PayLater tanpa bunga hanya aktif apabila saldo utama pengguna tidak mencukupi untuk menyelesaikan transaksi; saldo utama akan terpakai lebih dahulu hingga Rp 0 dan hanya selisih kekurangannya yang dicatat sebagai tagihan PayLater. Keterlambatan pelunasan atau pencapaian batas limit maksimal akan membekukan saldo secara otomatis hingga tagihan diselesaikan di koperasi.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading font-bold text-base text-slate-900">
          4. Pencairan Dana Mitra Kantin (Settlement)
        </h2>
        <p>
          Seluruh pembayaran yang diterima mitra kantin dicatat secara realtime dan dicairkan oleh Pengurus Koperasi Sekolah sesuai jadwal rekap harian, lengkap dengan penerbitan bukti Invoice PDF resmi.
        </p>
      </section>
    </LegalPageShell>
  );
}
