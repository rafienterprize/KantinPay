import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { withNeonWrite } from "@/lib/db/with-neon";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withNeonWrite(async () => {
    try {
      const session = await getSession(req);
      if (!session || session.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const { id } = await params;
      const existing = store.getUserById(id);
      if (!existing || existing.role !== "teacher") {
        return NextResponse.json({ error: "Data guru tidak ditemukan." }, { status: 404 });
      }

      const body = await req.json();

      // Quick Admin action: unlock/unfreeze teacher balance
      if (body.action === "unfreeze") {
        const res = store.unfreezeUserBalance(id);
        if (!res.success || !res.user) {
          return NextResponse.json(
            { error: res.message || "Gagal membuka bekuan saldo guru." },
            { status: 404 }
          );
        }
        await store.persist();
        const { passwordHash: _pw, ...safeTeacher } = res.user;
        const freeze = store.getUserBalanceFreezeStatus(id);
        return NextResponse.json({
          success: true,
          message: res.message,
          teacher: {
            ...safeTeacher,
            isBalanceFrozen: freeze.isFrozen,
            balanceFreezeReason: freeze.reason,
          },
        });
      }

      const updates: Record<string, unknown> = {};

      if (typeof body.fullName === "string" && body.fullName.trim()) {
        updates.fullName = body.fullName.trim();
      }
      if (typeof body.email === "string" && body.email.trim()) {
        const nextEmail = body.email.trim().toLowerCase();
        const dup = store.getUserByEmail(nextEmail);
        if (dup && dup.id !== id) {
          return NextResponse.json({ error: "Email sudah digunakan akun lain." }, { status: 400 });
        }
        updates.email = nextEmail;
      }
      if (typeof body.whatsappNumber === "string" && body.whatsappNumber.trim()) {
        updates.whatsappNumber = body.whatsappNumber.replace(/\D/g, "").slice(0, 15);
      }
      if (typeof body.nip === "string") {
        updates.nip = body.nip.replace(/\D/g, "").slice(0, 18) || undefined;
      }
      if (typeof body.department === "string" && body.department.trim()) {
        updates.department = body.department.trim();
      }
      if (typeof body.isDepartmentCoordinator === "boolean") {
        updates.isDepartmentCoordinator = body.isDepartmentCoordinator;
      }
      if (body.status === "active" || body.status === "inactive") {
        updates.status = body.status;
      }
      if (typeof body.password === "string" && body.password.trim()) {
        if (body.password.length < 6) {
          return NextResponse.json({ error: "Password minimal 6 karakter." }, { status: 400 });
        }
        updates.passwordHash = await bcrypt.hash(body.password, 10);
      }

      const updated = store.updateTeacher(id, updates);
      if (!updated) {
        return NextResponse.json({ error: "Gagal memperbarui data guru." }, { status: 500 });
      }

      if (typeof body.password === "string" && body.password.trim()) {
        store.addNotification({
          userId: updated.id,
          title: "Kata Sandi Diubah oleh Admin Koperasi",
          message:
            "Kata sandi akun KantinPay Anda telah diperbarui oleh Admin Koperasi. Jika Anda tidak merasa meminta perubahan ini, segera hubungi pengurus koperasi.",
          type: "warning",
        });
        await store.persist();
        if (updated.whatsappNumber) {
          await whatsappService
            .sendPasswordChangedNotice({
              fullName: updated.fullName,
              whatsappNumber: updated.whatsappNumber,
              channel: "Reset Kata Sandi oleh Admin Koperasi",
            })
            .catch(() => {});
        }
      }

      const { passwordHash: _pw, ...safeTeacher } = updated;
      return NextResponse.json({ success: true, teacher: safeTeacher });
    } catch (error) {
      console.error("Update teacher error:", error);
      return NextResponse.json({ error: "Terjadi kesalahan server." }, { status: 500 });
    }
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withNeonWrite(async () => {
    const session = await getSession(req);
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const deleted = store.deleteTeacher(id);
    if (!deleted) {
      return NextResponse.json({ error: "Data guru tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Akun guru berhasil dihapus." });
  });
}
