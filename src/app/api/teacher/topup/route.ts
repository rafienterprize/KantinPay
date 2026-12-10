import { NextRequest, NextResponse } from "next/server";
import { withNeonWrite } from "@/lib/db/with-neon";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  return withNeonWrite(async () => {
    const session = await getSession(req);
    if (!session || session.role !== "teacher") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const targetTeacherId = String(body.targetTeacherId || "");
    const amount = Number(body.amount);
    const notes = String(body.notes || "").trim();

    const result = store.submitTeacherCoordinatorTopUp({
      coordinatorId: session.id,
      targetTeacherId,
      amount,
      notes,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    const coordinator = store.getUserById(session.id);
    const target = store.getUserById(targetTeacherId);
    if (target?.whatsappNumber && typeof result.newBalance === "number") {
      await whatsappService
        .sendTopUpNotification({
          fullName: target.fullName,
          whatsappNumber: target.whatsappNumber,
          amount,
          newBalance: result.newBalance,
          sourceLabel: `Koordinator ${coordinator?.department || "Guru"} (${coordinator?.fullName || "Koordinator"})`,
        })
        .catch(() => {});
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      newBalance: result.newBalance,
    });
  });
}
