import { withNeonRead, withNeonWrite } from "@/lib/db/with-neon";
import { NextResponse } from "next/server";
import { settlementService } from "@/services/settlement.service";
import { whatsappService, normalizeIndonesianPhone } from "@/services/whatsapp.service";
import { store } from "@/lib/db/store";
import { getSession } from "@/lib/auth/session";

export async function GET() {
  return withNeonRead(async () => {
    const settlements = settlementService.getAllSettlements();
    return NextResponse.json({ settlements });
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
      const { settlementId, action } = body;

      if (!settlementId) {
        return NextResponse.json(
          { error: "ID settlement harus disertakan." },
          { status: 400 }
        );
      }

      if (action !== "settle" && action !== "process") {
        return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
      }

      const targetStatus: "settled" | "processing" =
        action === "settle" ? "settled" : "processing";
      const existing = settlementService
        .getAllSettlements()
        .find((s) => s.id === settlementId);
      const previousStatus = existing?.status;

      const res =
        action === "settle"
          ? settlementService.settleMerchant(settlementId, session.id)
          : settlementService.processMerchant(settlementId, session.id);

      if (!res.success || !res.settlement) {
        return NextResponse.json(
          { error: res.message || "Rekap settlement tidak ditemukan." },
          { status: 404 }
        );
      }

      const stl = res.settlement;
      const statusChanged = previousStatus !== targetStatus;

      if (statusChanged) {
        const canteen = store.getCanteenById(stl.canteenId);
        const canteenPhoneNorm = canteen?.whatsappNumber
          ? normalizeIndonesianPhone(canteen.whatsappNumber)
          : "";

        const merchantUser = canteen?.merchantUserId
          ? store.getUserById(canteen.merchantUserId)
          : store
              .getUsers()
              .find(
                (u) =>
                  u.role === "merchant" &&
                  canteenPhoneNorm &&
                  normalizeIndonesianPhone(u.whatsappNumber) === canteenPhoneNorm
              );

        const fmtNominal = `Rp ${Math.round(stl.totalAmount).toLocaleString("id-ID")}`;

        // Always push in-app website notification to merchant portal
        if (merchantUser) {
          store.addNotification({
            userId: merchantUser.id,
            title:
              targetStatus === "settled"
                ? "Pencairan Dana Selesai"
                : "Pencairan Dana Sedang Diproses",
            message:
              targetStatus === "settled"
                ? `Dana penjualan harian ${stl.canteenName} (${stl.settlementDate}) sebesar ${fmtNominal} (${stl.transactionCount} transaksi) telah selesai dicairkan oleh Koperasi. Ref: ${stl.referenceNumber}.`
                : `Rekap penjualan harian ${stl.canteenName} (${stl.settlementDate}) sebesar ${fmtNominal} sedang diproses pencairannya oleh Koperasi. Ref: ${stl.referenceNumber}.`,
            type: targetStatus === "settled" ? "success" : "info",
          });
        }

        // Commit to Neon Postgres FIRST before sending external WhatsApp notification
        await store.persist();

        // CRITICAL: Always send settlement WhatsApp notice to merchant even when
        // incoming-payment notifications (`whatsappNotifyEnabled`) are turned OFF!
        const targetPhone =
          canteen?.whatsappNumber || merchantUser?.whatsappNumber || "";
        if (targetPhone) {
          await whatsappService
            .sendSettlementNoticeToMerchant({
              ownerName:
                canteen?.ownerName || merchantUser?.fullName || stl.canteenName,
              canteenName: stl.canteenName,
              whatsappNumber: targetPhone,
              totalAmount: stl.totalAmount,
              transactionCount: stl.transactionCount,
              referenceNumber: stl.referenceNumber,
              settlementDate: stl.settlementDate,
              status: targetStatus,
            })
            .catch((err) => {
              console.warn("[Settlement] WhatsApp dispatch warning:", err);
            });
        }
      }

      return NextResponse.json(res);
    } catch (err) {
      console.error("Settlement action error:", err);
      return NextResponse.json(
        { error: "Gagal memproses status settlement." },
        { status: 500 }
      );
    }
  });
}
