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

    let updated =
      typeof store.setUserPrivacyMode === "function"
        ? store.setUserPrivacyMode(currentUser.id, enabled)
        : null;

    if (!updated) {
      currentUser.privacyMode = enabled;
      currentUser.updatedAt = new Date().toISOString();
      updated = currentUser;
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
