import { withNeonRead, withNeonWrite } from "@/lib/db/with-neon";
import { NextResponse } from "next/server";
import { settlementService } from "@/services/settlement.service";
import { whatsappService, normalizeIndonesianPhone } from "@/services/whatsapp.service";
import { store } from "@/lib/db/store";
import { getSession } from "@/lib/auth/session";
import { buildSettlementInvoiceUrl } from "@/lib/invoice-pdf";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

function buildDailyBreakdown(settlementId: string) {
  const stl = store.getSettlementById(settlementId);
  if (!stl) return [];
  const txs = store.getTransactionsForSettlement(stl);
  const map = new Map<string, { dateLabel: string; count: number; total: number }>();
  for (const tx of txs) {
    const d = new Date(tx.createdAt);
    const valid = Number.isNaN(d.getTime()) ? new Date() : d;
    const wib = new Date(valid.getTime() + WIB_OFFSET_MS);
    const key = `${wib.getUTCFullYear()}-${String(wib.getUTCMonth() + 1).padStart(2, "0")}-${String(
      wib.getUTCDate()
    ).padStart(2, "0")}`;
    const dateLabel = `${String(wib.getUTCDate()).padStart(2, "0")} ${
      MONTHS_SHORT[wib.getUTCMonth()] || "Jan"
    } ${wib.getUTCFullYear()}`;
    const prev = map.get(key) || { dateLabel, count: 0, total: 0 };
    prev.count += 1;
    prev.total += tx.amount;
    map.set(key, prev);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, val]) => val);
}

export async function GET() {
  return withNeonRead(async () => {
    const settlements = settlementService.getAllSettlements().map((s) => ({
      ...s,
      dailyBreakdown: buildDailyBreakdown(s.id),
    }));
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
      const reqOrigin = request.headers.get("origin") || undefined;
      const invoiceUrl = buildSettlementInvoiceUrl(
        stl.id,
        reqOrigin && !reqOrigin.includes("localhost") && !reqOrigin.includes("127.0.0.1")
          ? reqOrigin
          : undefined
      );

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

        // CRITICAL: Always send settlement PDF document directly to merchant WhatsApp
        // even when incoming-payment notifications (`whatsappNotifyEnabled`) are turned OFF!
        const targetPhone =
          canteen?.whatsappNumber || merchantUser?.whatsappNumber || "";
        if (targetPhone) {
          const ownerDisplay =
            canteen?.ownerName || merchantUser?.fullName || stl.canteenName;

          if (targetStatus === "settled") {
            // Send the PDF file directly as a WhatsApp Document (with full summary caption, no token/link shown!)
            const docSent = await whatsappService
              .sendSettlementInvoiceDocument({
                ownerName: ownerDisplay,
                canteenName: stl.canteenName,
                whatsappNumber: targetPhone,
                totalAmount: stl.totalAmount,
                transactionCount: stl.transactionCount,
                referenceNumber: stl.referenceNumber,
                settlementDate: stl.settlementDate,
                invoiceUrl,
              })
              .catch((err) => {
                console.warn("[Settlement] WhatsApp PDF dispatch warning:", err);
                return false;
              });

            // Fallback to clean text notice (without token URL) only if PDF document failed
            if (!docSent) {
              await whatsappService
                .sendSettlementNoticeToMerchant({
                  ownerName: ownerDisplay,
                  canteenName: stl.canteenName,
                  whatsappNumber: targetPhone,
                  totalAmount: stl.totalAmount,
                  transactionCount: stl.transactionCount,
                  referenceNumber: stl.referenceNumber,
                  settlementDate: stl.settlementDate,
                  status: "settled",
                })
                .catch((err) => {
                  console.warn("[Settlement] WhatsApp fallback warning:", err);
                });
            }
          } else {
            await whatsappService
              .sendSettlementNoticeToMerchant({
                ownerName: ownerDisplay,
                canteenName: stl.canteenName,
                whatsappNumber: targetPhone,
                totalAmount: stl.totalAmount,
                transactionCount: stl.transactionCount,
                referenceNumber: stl.referenceNumber,
                settlementDate: stl.settlementDate,
                status: "processing",
              })
              .catch((err) => {
                console.warn("[Settlement] WhatsApp dispatch warning:", err);
              });
          }
        }
      }

      return NextResponse.json({ ...res, invoiceUrl });
    } catch (err) {
      console.error("Settlement action error:", err);
      return NextResponse.json(
        { error: "Gagal memproses status settlement." },
        { status: 500 }
      );
    }
  });
}
