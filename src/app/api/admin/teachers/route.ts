import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { withNeonRead, withNeonWrite } from "@/lib/db/with-neon";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return withNeonRead(async () => {
    const session = await getSession(req);
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const search = (req.nextUrl.searchParams.get("search") || "").trim().toLowerCase();
    const department = (req.nextUrl.searchParams.get("department") || "all").trim();

    let teachers = store.getTeachers().map(({ passwordHash: _pw, ...safe }) => {
      const freeze = store.getUserBalanceFreezeStatus(safe.id);
      return {
        ...safe,
        isBalanceFrozen: freeze.isFrozen,
        balanceFreezeReason: freeze.reason,
      };
    });

    if (department && department !== "all") {
      teachers = teachers.filter((t) => (t.department || "") === department);
    }

    if (search) {
      teachers = teachers.filter(
        (t) =>
          t.fullName.toLowerCase().includes(search) ||
          (t.nip || "").toLowerCase().includes(search) ||
          t.email.toLowerCase().includes(search) ||
          (t.department || "").toLowerCase().includes(search) ||
          (t.whatsappNumber || "").includes(search)
      );
    }

    const allTeachers = store.getTeachers();
    return NextResponse.json({
      teachers,
      departments: store.getTeacherDepartments(),
      summary: {
        totalTeachers: allTeachers.length,
        totalBalance: allTeachers.reduce((s, t) => s + t.balance, 0),
        totalCoordinators: allTeachers.filter((t) => t.isDepartmentCoordinator).length,
      },
    });
  });
}

export async function POST(req: NextRequest) {
  return withNeonWrite(async () => {
    try {
      const session = await getSession(req);
      if (!session || session.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const body = await req.json();
      const fullName = String(body.fullName || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const whatsappNumber = String(body.whatsappNumber || "").replace(/\D/g, "");
      const nip = String(body.nip || "").replace(/\D/g, "").slice(0, 18);
      const department = String(body.department || "").trim();
      const isDepartmentCoordinator = Boolean(body.isDepartmentCoordinator);

      if (!fullName || !email || !password || !whatsappNumber || !department) {
        return NextResponse.json(
          { error: "Nama, email, password, nomor WhatsApp, dan jurusan/kelompok guru wajib diisi." },
          { status: 400 }
        );
      }

      if (password.length < 6) {
        return NextResponse.json(
          { error: "Kata sandi minimal 6 karakter." },
          { status: 400 }
        );
      }

      if (store.getUserByEmail(email)) {
        return NextResponse.json(
          { error: "Email sudah terdaftar di KantinPay." },
          { status: 400 }
        );
      }

      if (store.getUserByWhatsapp(whatsappNumber)) {
        return NextResponse.json(
          { error: "Nomor WhatsApp sudah digunakan oleh akun lain." },
          { status: 400 }
        );
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const newTeacher = store.addTeacher({
        fullName,
        email,
        passwordHash,
        whatsappNumber,
        nip: nip || undefined,
        department,
        isDepartmentCoordinator,
        balance: 0,
        status: "active",
      });

      const waDispatch = await whatsappService
        .sendTeacherOnboardingMessage({
          fullName: newTeacher.fullName,
          email: newTeacher.email,
          department: newTeacher.department || "Guru",
          isCoordinator: Boolean(newTeacher.isDepartmentCoordinator),
          whatsappNumber: newTeacher.whatsappNumber,
        })
        .catch(() => null);

      const { passwordHash: _pw, ...safeTeacher } = newTeacher;

      return NextResponse.json({
        success: true,
        teacher: safeTeacher,
        whatsappBot: waDispatch,
      });
    } catch (error) {
      console.error("Create teacher error:", error);
      return NextResponse.json(
        { error: "Terjadi kesalahan saat mendaftarkan guru." },
        { status: 500 }
      );
    }
  });
}
