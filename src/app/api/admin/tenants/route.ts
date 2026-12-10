import { withNeonRead, withNeonWrite } from "@/lib/db/with-neon";
import { NextResponse } from "next/server";
import { canteenService } from "@/services/canteen.service";
import { whatsappService } from "@/services/whatsapp.service";
import { getSession } from "@/lib/auth/session";

export async function GET(request: Request) {
  return withNeonRead(async () => {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";
  const categoryFilter = searchParams.get("category") || "";
  const statusFilter = searchParams.get("status") || "";
  const sortBy = searchParams.get("sortBy") || "name";

  let canteens = canteenService.getCanteens(search, categoryFilter, statusFilter);

  if (sortBy === "sales") {
    canteens = [...canteens].sort((a, b) => b.dailyTotal - a.dailyTotal);
  } else if (sortBy === "transactions") {
    canteens = [...canteens].sort((a, b) => b.dailyCount - a.dailyCount);
  } else {
    canteens = [...canteens].sort((a, b) => a.name.localeCompare(b.name));
  }

  return NextResponse.json({ canteens });

  });
}

export async function POST(request: Request) {
  return withNeonWrite(async () => {
  const session = await getSession(request);
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { name, ownerName, whatsappNumber, email, password, description, category } = body;

    if (!name || !ownerName || !whatsappNumber || !email || !password) {
      return NextResponse.json(
        { error: "Nama kantin, pemilik, WhatsApp, email, dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { error: "Kata sandi akun kantin minimal 6 karakter." },
        { status: 400 }
      );
    }

    const result = canteenService.createCanteen({
      name,
      ownerName,
      whatsappNumber,
      email,
      password,
      description,
      category,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || result.message },
        { status: 400 }
      );
    }

    // Automatically trigger WhatsApp Bot onboarding chat asking canteen owner to save bot contact
    const whatsappBot = await whatsappService.sendCanteenOnboardingMessage({
      canteenName: result.canteen?.name || name,
      ownerName: result.canteen?.ownerName || ownerName,
      whatsappNumber: result.canteen?.whatsappNumber || whatsappNumber,
      email,
    });

    return NextResponse.json({
      ...result,
      whatsappBot,
    });
  } catch (err) {
    console.error("Create tenant error:", err);
    return NextResponse.json({ error: "Gagal menambahkan kantin." }, { status: 500 });
  }

  });
}
