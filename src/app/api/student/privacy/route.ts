import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    const currentUser = store.getUserById(session.id);
    if (!currentUser || currentUser.role !== "student") {
      return NextResponse.json(
        { error: "Pengaturan privasi hanya tersedia untuk akun siswa." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const enabled = Boolean(body?.privacyMode);
    const updated = store.setUserPrivacyMode(currentUser.id, enabled);

    if (!updated) {
      return NextResponse.json(
        { error: "Akun siswa tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      privacyMode: Boolean(updated.privacyMode),
      message: updated.privacyMode
        ? "Mode Privasi AKTIF. Saldo dan transaksi Anda disembunyikan dari sesama siswa biasa (Ketua Kelas & Koperasi tetap dapat melihat)."
        : "Mode Privasi NONAKTIF. Saldo dan transaksi Anda kini dapat dilihat di daftar kelas.",
    });
  } catch (error) {
    console.error("Failed to toggle privacy mode:", error);
    return NextResponse.json(
      { error: "Gagal mengubah pengaturan privasi." },
      { status: 500 }
    );
  }
}
