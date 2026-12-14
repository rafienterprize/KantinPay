import { withNeonWrite } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";

export async function PATCH(req: NextRequest) {
  return withNeonWrite(async () => {
    try {
      const session = await getSession(req);
      if (!session) {
        return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
      }

      const currentUser = store.getUserById(session.id);
      if (!currentUser || currentUser.role !== "teacher") {
        return NextResponse.json(
          { error: "Pengaturan privasi ini hanya tersedia untuk akun guru." },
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
          ? "Mode Privasi AKTIF (timbal balik). Rekan guru tidak bisa melihat saldo Anda, dan Anda juga tidak bisa melihat saldo rekan guru. Koordinator Guru & Koperasi tetap dapat melihat."
          : "Mode Privasi NONAKTIF. Anda dan rekan guru (yang tidak menyalakan privasi) kini dapat saling melihat saldo kelompok.",
      });
    } catch (error) {
      console.error("Failed to toggle teacher privacy mode:", error);
      return NextResponse.json(
        { error: "Gagal mengubah pengaturan privasi." },
        { status: 500 }
      );
    }
  });
}
