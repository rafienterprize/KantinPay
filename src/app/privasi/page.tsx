import React from "react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export const metadata = {
  title: "Kebijakan Privasi | KantinPay",
  description: "Kebijakan privasi dan perlindungan data pengguna ekosistem KantinPay SMKN 7 Semarang.",
};

export default function PrivasiPage() {
  return (
    <LegalPageShell
      activeTab="privasi"
      badge="Privasi & Perlindungan Data"
      title="Kebijakan Privasi KantinPay"
      subtitle="Komitmen kami dalam menjaga kerahasiaan identitas, saldo, dan riwayat transaksi warga sekolah di ekosistem KantinPay."
      updatedAt="18 Desember 2026"
    >
      <section className="space-y-2">
        <h2 className="font-heading font-bold text-base text-slate-900">
          1. Data yang Kami Kumpulkan
        </h2>
        <p>
          KantinPay hanya mengumpulkan data yang diperlukan untuk operasional pembayaran digital internal sekolah, meliputi nama lengkap, NIS/NIP, kelas atau jurusan, alamat email, nomor WhatsApp aktif, serta catatan transaksi pembayaran, top-up, dan PayLater.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading font-bold text-base text-slate-900">
          2. Penggunaan Data &amp; Integrasi WhatsApp Bot
        </h2>
        <p>
          Nomor WhatsApp yang didaftarkan oleh Pengurus Koperasi digunakan khusus untuk autentikasi Bot WhatsApp Official KantinPay, pengiriman struk pembayaran, pengingat tagihan PayLater, reset kata sandi mandiri, serta pengiriman invoice PDF pencairan dana bagi mitra kantin.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading font-bold text-base text-slate-900">
          3. Mode Privasi Saldo &amp; Transaksi
        </h2>
        <p>
          Siswa dan guru dapat mengaktifkan fitur <strong>Mode Privasi</strong> di dashboard masing-masing untuk menyembunyikan nominal saldo dan rincian transaksi dari rekan sekelas atau rekan sejawat. Data transaksi publik pada halaman utama tidak pernah menampilkan omset atau saldo pribadi pengguna.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading font-bold text-base text-slate-900">
          4. Keamanan Penyimpanan
        </h2>
        <p>
          Seluruh kata sandi disimpan dalam bentuk terenkripsi (<em>bcrypt hash</em>), autentikasi sesi menggunakan token aman, dan halaman masuk dilindungi verifikasi anti-bot Cloudflare Turnstile. Kami tidak pernah menjual atau membagikan data pengguna kepada pihak ketiga di luar kebutuhan operasional sekolah.
        </p>
      </section>
    </LegalPageShell>
  );
}
