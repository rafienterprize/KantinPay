import { withNeonWrite } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import { userService } from "@/services/user.service";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";
import bcrypt from "bcryptjs";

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

      // Quick Admin action: unlock/unfreeze student balance
      if (body.action === "unfreeze") {
        const res = store.unfreezeUserBalance(id);
        if (!res.success || !res.user) {
          return NextResponse.json(
            { error: res.message || "Gagal membuka bekuan saldo." },
            { status: 404 }
          );
        }
        await store.persist();
        const { passwordHash: _pw, ...safeStudent } = res.user;
        const freeze = store.getUserBalanceFreezeStatus(id);
        return NextResponse.json({
          success: true,
          message: res.message,
          student: {
            ...safeStudent,
            isBalanceFrozen: freeze.isFrozen,
            balanceFreezeReason: freeze.reason,
          },
        });
      }

      const {
        fullName,
        studentId,
        email,
        whatsappNumber,
        className,
        isClassLeader,
        password,
      } = body;

      if (!fullName || !studentId || !email || !whatsappNumber) {
        return NextResponse.json(
          { error: "Semua field wajib diisi" },
          { status: 400 }
        );
      }

      const existingStudent = store.getUserById(id);
      if (!existingStudent) {
        return NextResponse.json(
          { error: "Siswa tidak ditemukan" },
          { status: 404 }
        );
      }

      const allStudents = store.getStudents();
      const duplicateStudentId = allStudents.find(
        (s) => s.id !== id && s.studentId === studentId
      );
      if (duplicateStudentId) {
        return NextResponse.json(
          { error: "NIS sudah digunakan oleh siswa lain" },
          { status: 400 }
        );
      }

      const duplicateEmail = allStudents.find(
        (s) => s.id !== id && s.email === email
      );
      if (duplicateEmail) {
        return NextResponse.json(
          { error: "Email sudah digunakan oleh siswa lain" },
          { status: 400 }
        );
      }

      const updateData: Record<string, unknown> = {
        fullName,
        studentId,
        email,
        whatsappNumber,
        className,
      };

      if (typeof isClassLeader === "boolean") {
        updateData.isClassLeader = isClassLeader;
      }

      if (password) {
        updateData.passwordHash = await bcrypt.hash(password, 10);
      }

      const wasLeader = Boolean(existingStudent.isClassLeader);
      const willBeLeader =
        typeof isClassLeader === "boolean" ? isClassLeader : wasLeader;
      const targetClass = className || existingStudent.className || "";

      // Capture any existing Ketua Kelas in targetClass who will be replaced
      const demotedLeaders =
        willBeLeader && targetClass
          ? store
              .getStudents()
              .filter(
                (s) =>
                  s.id !== id &&
                  s.className === targetClass &&
                  Boolean(s.isClassLeader)
              )
          : [];

      const updatedStudent = userService.updateStudent(id, updateData);

      if (!updatedStudent) {
        return NextResponse.json(
          { error: "Gagal memperbarui data siswa" },
          { status: 500 }
        );
      }

      const waTasks: Array<Promise<unknown>> = [];

      // 1. Notify newly promoted Ketua Kelas (Website + WhatsApp)
      if (!wasLeader && willBeLeader) {
        store.addNotification({
          userId: updatedStudent.id,
          title: "Anda Diangkat Menjadi Ketua Kelas",
          message: `Selamat! Anda resmi ditetapkan sebagai Ketua Kelas ${targetClass}. Akses Top-Up teman sekelas di Website & Bot WhatsApp sekarang aktif.`,
          type: "success",
        });
        if (updatedStudent.whatsappNumber) {
          waTasks.push(
            whatsappService
              .sendClassLeaderRoleNotice({
                fullName: updatedStudent.fullName,
                whatsappNumber: updatedStudent.whatsappNumber,
                className: targetClass,
                status: "promoted",
              })
              .catch(() => {})
          );
        }
      }

      // 2. Notify previous Ketua Kelas who was replaced (Website + WhatsApp)
      for (const prev of demotedLeaders) {
        store.addNotification({
          userId: prev.id,
          title: "Pergantian Jabatan Ketua Kelas",
          message: `Jabatan Ketua Kelas ${targetClass} Anda telah selesai dan berpindah ke ${updatedStudent.fullName}. Akun Anda kini berstatus Siswa Biasa.`,
          type: "info",
        });
        if (prev.whatsappNumber) {
          waTasks.push(
            whatsappService
              .sendClassLeaderRoleNotice({
                fullName: prev.fullName,
                whatsappNumber: prev.whatsappNumber,
                className: targetClass,
                status: "demoted",
                replacedByName: updatedStudent.fullName,
              })
              .catch(() => {})
          );
        }
      }

      // 3. Notify manually demoted Ketua Kelas (Website + WhatsApp)
      if (wasLeader && !willBeLeader) {
        store.addNotification({
          userId: updatedStudent.id,
          title: "Jabatan Ketua Kelas Dicabut",
          message: `Jabatan Ketua Kelas ${targetClass} Anda telah dinonaktifkan oleh Pengurus Koperasi. Akun Anda kini berstatus Siswa Biasa.`,
          type: "info",
        });
        if (updatedStudent.whatsappNumber) {
          waTasks.push(
            whatsappService
              .sendClassLeaderRoleNotice({
                fullName: updatedStudent.fullName,
                whatsappNumber: updatedStudent.whatsappNumber,
                className: targetClass,
                status: "demoted",
              })
              .catch(() => {})
          );
        }
      }

      // 4. Mandatory security notification when Admin resets student password (Website + WhatsApp)
      if (typeof password === "string" && password.trim()) {
        store.addNotification({
          userId: updatedStudent.id,
          title: "Kata Sandi Diubah oleh Admin Koperasi",
          message:
            "Kata sandi akun KantinPay Anda telah diperbarui oleh Admin Koperasi. Jika Anda tidak merasa meminta perubahan ini, segera hubungi pengurus koperasi.",
          type: "warning",
        });
        if (updatedStudent.whatsappNumber) {
          waTasks.push(
            whatsappService
              .sendPasswordChangedNotice({
                fullName: updatedStudent.fullName,
                whatsappNumber: updatedStudent.whatsappNumber,
                channel: "Reset Kata Sandi oleh Admin Koperasi",
              })
              .catch(() => {})
          );
        }
      }

      // Commit to Neon Postgres FIRST before dispatching external WhatsApp messages
      if (waTasks.length > 0) {
        await store.persist();
        await Promise.allSettled(waTasks);
      }

      return NextResponse.json({
        success: true,
        student: updatedStudent,
      });
    } catch (error) {
      console.error("Error updating student:", error);
      return NextResponse.json(
        { error: "Terjadi kesalahan saat memperbarui data siswa" },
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

      const existingStudent = store.getUserById(id);
      if (!existingStudent) {
        return NextResponse.json(
          { error: "Siswa tidak ditemukan" },
          { status: 404 }
        );
      }

      const deleted = store.deleteStudent(id);

      if (!deleted) {
        return NextResponse.json(
          { error: "Gagal menghapus akun siswa" },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "Akun siswa berhasil dihapus",
      });
    } catch (error) {
      console.error("Error deleting student:", error);
      return NextResponse.json(
        { error: "Terjadi kesalahan saat menghapus akun siswa" },
        { status: 500 }
      );
    }
  });
}
