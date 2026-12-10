import { withNeonWrite } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ className: string }> }
) {
  return withNeonWrite(async () => {
  try {
    const session = await getSession(req);
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { className } = await params;
    const decodedClassName = decodeURIComponent(className);
    const body = await req.json().catch(() => ({}));
    const { mode = "full", amount, dueDays } = body as {
      mode?: "full" | "partial" | "set_due_days";
      amount?: number;
      dueDays?: number;
    };

    if (mode === "set_due_days") {
      if (!dueDays || Number(dueDays) < 1 || Number(dueDays) > 30) {
        return NextResponse.json(
          { error: "Tenggat hari harus antara 1 sampai 30 hari." },
          { status: 400 }
        );
      }
      const result = store.setClassBillingDueDays(decodedClassName, Number(dueDays));
      if (!result.success) {
        return NextResponse.json({ error: result.message }, { status: 400 });
      }
      return NextResponse.json({
        success: true,
        message: result.message,
        billing: result.billing,
      });
    }

    if (mode === "partial" && (!amount || Number(amount) <= 0)) {
      return NextResponse.json(
        { error: "Masukkan nominal pembayaran yang valid." },
        { status: 400 }
      );
    }

    const result = store.payClassBilling(
      decodedClassName,
      mode === "full" ? undefined : Number(amount),
      session.id
    );

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      billing: result.billing,
    });
  } catch (error) {
    console.error("Pay class billing error:", error);
    return NextResponse.json(
      { error: "Gagal memproses pembayaran tagihan kelas." },
      { status: 500 }
    );
  }

  });
}
