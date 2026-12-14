import { withNeonRead, withNeonWrite } from "@/lib/db/with-neon";
import { NextResponse } from "next/server";
import { userService } from "@/services/user.service";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";
import { getSession } from "@/lib/auth/session";

export async function GET(request: Request) {
  return withNeonRead(async () => {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";
  const classFilter = searchParams.get("class") || "";
  const statusFilter = searchParams.get("status") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "10", 10);

  const students = userService.getStudents(search, classFilter, statusFilter);
  const total = students.length;
  const startIndex = (page - 1) * limit;
  const paginatedStudents = students.slice(startIndex, startIndex + limit).map((s) => {
    const freeze = store.getUserBalanceFreezeStatus(s.id);
    return {
      ...s,
      isBalanceFrozen: freeze.isFrozen,
      balanceFreezeReason: freeze.reason,
    };
  });

  return NextResponse.json({
    students: paginatedStudents,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });

  });
}

export async function POST(request: Request) {
  return withNeonWrite(async () => {
  const session = await getSession(request);
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Hanya admin koperasi yang memiliki hak akses." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { fullName, studentId, email, password, whatsappNumber, className, isClassLeader, initialBalance } = body;

    if (!fullName || !studentId || !email || !password || !whatsappNumber || !className) {
      return NextResponse.json(
        { error: "Nama lengkap, NIS, email, kata sandi, nomor WhatsApp, dan kelas wajib diisi." },
        { status: 400 }
      );
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { error: "Kata sandi akun siswa minimal 6 karakter." },
        { status: 400 }
      );
    }

    const cleanNis = String(studentId).replace(/\D/g, "");
    if (!cleanNis || cleanNis.length > 12) {
      return NextResponse.json(
        { error: "NIS harus berupa angka dengan panjang maksimal 12 digit." },
        { status: 400 }
      );
    }

    const result = await userService.createStudent({
      fullName,
      studentId: cleanNis,
      email,
      password,
      whatsappNumber,
      className,
      isClassLeader: Boolean(isClassLeader),
      initialBalance: Number(initialBalance) || 0,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    // Automatically trigger WhatsApp Bot onboarding chat asking student to save bot contact
    const whatsappBot = await whatsappService.sendStudentOnboardingMessage({
      fullName,
      className,
      whatsappNumber,
      email,
    });

    return NextResponse.json({
      success: true,
      message: result.message,
      user: result.user,
      whatsappBot,
    });
  } catch (err) {
    console.error("Add student error:", err);
    return NextResponse.json({ error: "Gagal menambahkan data siswa." }, { status: 500 });
  }

  });
}
