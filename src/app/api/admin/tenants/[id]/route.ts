import { withNeonWrite } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { whatsappService, normalizeIndonesianPhone } from "@/services/whatsapp.service";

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
      const body = await req.json();
      const {
        name,
        ownerName,
        whatsappNumber,
        email,
        category,
        description,
        password,
        whatsappNotifyEnabled,
      } = body;

      if (!name || !ownerName || !whatsappNumber || !category) {
        return NextResponse.json(
          { error: "Semua field wajib diisi" },
          { status: 400 }
        );
      }

      const existingTenant = store.getCanteenById(id);
      if (!existingTenant) {
        return NextResponse.json(
          { error: "Tenant tidak ditemukan" },
          { status: 404 }
        );
      }

      const allCanteens = store.getCanteens();
      const duplicateName = allCanteens.find(
        (c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase()
      );
      if (duplicateName) {
        return NextResponse.json(
          { error: "Nama kantin sudah digunakan oleh tenant lain" },
          { status: 400 }
        );
      }

      const updateData: {
        name: string;
        ownerName: string;
        whatsappNumber: string;
        category: string;
        description?: string;
        whatsappNotifyEnabled?: boolean;
      } = {
        name,
        ownerName,
        whatsappNumber,
        category,
        description,
      };
      if (typeof whatsappNotifyEnabled === "boolean") {
        updateData.whatsappNotifyEnabled = whatsappNotifyEnabled;
      }

      const prevPhoneNorm = normalizeIndonesianPhone(existingTenant.whatsappNumber || "");
      const linkedMerchantUser =
        (existingTenant.merchantUserId
          ? store.getUserById(existingTenant.merchantUserId)
          : undefined) ||
        store
          .getUsers()
          .find(
            (u) =>
              u.role === "merchant" &&
              prevPhoneNorm &&
              normalizeIndonesianPhone(u.whatsappNumber || "") === prevPhoneNorm
          );

      const cleanEmail =
        typeof email === "string" && email.trim() ? email.trim().toLowerCase() : "";
      if (cleanEmail) {
        const dupEmail = store.getUserByEmail(cleanEmail);
        if (dupEmail && dupEmail.id !== linkedMerchantUser?.id) {
          return NextResponse.json(
            { error: "Email sudah digunakan oleh akun lain" },
            { status: 400 }
          );
        }
      }

      const updatedTenant = store.updateCanteen(id, updateData);

      if (!updatedTenant) {
        return NextResponse.json(
          { error: "Gagal memperbarui data tenant" },
          { status: 500 }
        );
      }

      // Keep linked merchant user profile (email, whatsappNumber, fullName) in sync
      if (linkedMerchantUser) {
        const userUpdates: Record<string, unknown> = {
          fullName: ownerName,
          whatsappNumber,
        };
        if (cleanEmail) {
          userUpdates.email = cleanEmail;
        }
        store.updateStudent(linkedMerchantUser.id, userUpdates);
      }

      if (typeof password === "string" && password.trim()) {
        if (password.length < 6) {
          return NextResponse.json(
            { error: "Password minimal 6 karakter" },
            { status: 400 }
          );
        }
        const bcrypt = await import("bcryptjs");
        const passwordHash = await bcrypt.hash(password, 10);

        const phoneNorm = normalizeIndonesianPhone(updatedTenant.whatsappNumber || "");
        const merchantUser =
          (updatedTenant.merchantUserId
            ? store.getUserById(updatedTenant.merchantUserId)
            : undefined) ||
          store
            .getUsers()
            .find(
              (u) =>
                u.role === "merchant" &&
                phoneNorm &&
                normalizeIndonesianPhone(u.whatsappNumber || "") === phoneNorm
            );

        if (merchantUser) {
          store.updateUserPassword(merchantUser.id, passwordHash);
          store.addNotification({
            userId: merchantUser.id,
            title: "Kata Sandi Diubah oleh Admin Koperasi",
            message: `Kata sandi akun kantin ${updatedTenant.name} telah diperbarui oleh Admin Koperasi. Jika Anda tidak merasa meminta perubahan ini, segera hubungi pengurus koperasi.`,
            type: "warning",
          });
        }

        // Commit to Neon Postgres FIRST before sending external security WhatsApp notice
        await store.persist();

        // CRITICAL: Password change is a security notice — ALWAYS send to WhatsApp
        // even when the canteen has disabled incoming payment alerts (`whatsappNotifyEnabled === false`).
        const targetPhone =
          updatedTenant.whatsappNumber || merchantUser?.whatsappNumber || "";
        if (targetPhone) {
          await whatsappService
            .sendPasswordChangedNotice({
              fullName:
                updatedTenant.ownerName ||
                merchantUser?.fullName ||
                updatedTenant.name,
              whatsappNumber: targetPhone,
              channel: "Reset Kata Sandi oleh Admin Koperasi",
            })
            .catch((err) => {
              console.warn("[TenantPasswordReset] WhatsApp notice warning:", err);
            });
        }
      }

      return NextResponse.json({
        success: true,
        tenant: updatedTenant,
      });
    } catch (error) {
      console.error("Error updating tenant:", error);
      return NextResponse.json(
        { error: "Terjadi kesalahan saat memperbarui data tenant" },
        { status: 500 }
      );
    }
  });
}

export async function DELETE(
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
      const existing = store.getCanteenById(id);
      if (!existing) {
        return NextResponse.json(
          { error: "Kantin tidak ditemukan" },
          { status: 404 }
        );
      }

      const deleted = store.deleteCanteen(id);
      if (!deleted) {
        return NextResponse.json(
          { error: "Gagal menghapus data kantin" },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: `Kantin ${existing.name} berhasil dihapus`,
      });
    } catch (error) {
      console.error("Error deleting tenant:", error);
      return NextResponse.json(
        { error: "Terjadi kesalahan saat menghapus kantin" },
        { status: 500 }
      );
    }
  });
}
