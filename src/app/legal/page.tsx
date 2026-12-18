import React from "react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export const metadata = {
  title: "Informasi Legal | KantinPay",
  description: "Informasi legal, hak cipta, dan kepatuhan ekosistem KantinPay SMK Negeri 7 Semarang.",
};

export default function LegalPage() {
  return (
    <LegalPageShell
      activeTab="legal"
      badge="Legal & Hak Cipta"
      title="Informasi Legal KantinPay"
      subtitle="Keterangan resmi mengenai status platform, kepemilikan kekayaan intelektual, dan kontak pengelola KantinPay."
      updatedAt="18 Desember 2026"
    >
      <section className="space-y-2">
        <h2 className="font-heading font-bold text-base text-slate-900">
          1. Identitas Pengembang &amp; Pengelola
        </h2>
        <p>
          <strong>KantinPay</strong> dikembangkan oleh tim siswa jurusan <strong>Sistem Informasi, Jaringan, dan Aplikasi (SIJA) — SMK Negeri 7 Semarang</strong> sebagai inovasi digitalisasi operasional koperasi dan UMKM kantin sekolah.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading font-bold text-base text-slate-900">
          2. Status Sistem Non-Perbankan (Closed-Loop)
        </h2>
        <p>
          KantinPay bukan merupakan lembaga perbankan maupun penerbit uang elektronik publik. Saldo yang tercatat di dalam sistem berfungsi sebagai pencatatan kas internal koperasi sekolah yang hanya dapat digunakan di mitra kantin resmi terdaftar.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading font-bold text-base text-slate-900">
          3. Hak Cipta &amp; Lisensi
        </h2>
        <p>
          Seluruh antarmuka, kode sumber, desain, dan merek <strong>KantinPay</strong> dilindungi hak cipta © 2026 Tim KantinPay SIJA SMK Negeri 7 Semarang dan didistribusikan sesuai ketentuan lisensi proyek yang berlaku.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading font-bold text-base text-slate-900">
          4. Kontak Resmi Koperasi
        </h2>
        <p>
          Untuk pertanyaan hukum, kendala akun, atau informasi kemitraan kantin sekolah, silakan menghubungi Pengurus Koperasi melalui WhatsApp resmi di{" "}
          <a
            href="https://wa.me/6285742040461"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0284c7] hover:underline"
          >
            +62 857-4204-0461
          </a>{" "}
          atau mengunjungi situs resmi{" "}
          <a
            href="https://smkn7semarang.sch.id"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0284c7] hover:underline"
          >
            smkn7semarang.sch.id
          </a>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
