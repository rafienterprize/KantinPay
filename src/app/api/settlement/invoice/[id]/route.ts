import { NextRequest, NextResponse } from "next/server";
import { withNeonRead } from "@/lib/db/with-neon";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import {
  generateSettlementInvoicePdf,
  verifySettlementInvoiceToken,
} from "@/lib/invoice-pdf";
import { normalizeIndonesianPhone } from "@/services/whatsapp.service";

export const dynamic = "force-dynamic";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function getWibDateKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const wib = new Date(valid.getTime() + WIB_OFFSET_MS);
  const y = wib.getUTCFullYear();
  const m = String(wib.getUTCMonth() + 1).padStart(2, "0");
  const day = String(wib.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withNeonRead(async () => {
    const { id } = await params;
    const token = req.nextUrl.searchParams.get("token");
    const forceDownload = req.nextUrl.searchParams.get("download") === "1";

    // Auth check: either valid HMAC token (for WA document/link) OR authenticated admin / owning merchant
    const hasValidToken = verifySettlementInvoiceToken(id, token);
    const session = hasValidToken ? null : await getSession(req);

    const settlements = store.getSettlements();
    const settlement = settlements.find((s) => s.id === id);
    if (!settlement) {
      return NextResponse.json(
        { error: "Rekap pencairan tidak ditemukan." },
        { status: 404 }
      );
    }

    const canteen = store.getCanteenById(settlement.canteenId);

    if (!hasValidToken) {
      if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      if (session.role !== "admin") {
        // Allow merchant only if this settlement belongs to their own canteen
        const merchantUser = store.getUserById(session.id);
        const ownsCanteen =
          session.role === "merchant" &&
          canteen &&
          (canteen.merchantUserId === session.id ||
            (merchantUser?.whatsappNumber &&
              canteen.whatsappNumber &&
              normalizeIndonesianPhone(merchantUser.whatsappNumber) ===
                normalizeIndonesianPhone(canteen.whatsappNumber)));
        if (!ownsCanteen) {
          return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
        }
      }
    }

    // Extract the YYYY-MM-DD date key from settlement id (`stl-<canteenId>-YYYY-MM-DD`) or today WIB
    const dateMatch = settlement.id.match(/(\d{4}-\d{2}-\d{2})$/);
    const dateKey = dateMatch ? dateMatch[1] : getWibDateKey(new Date());

    const dayTransactions = store
      .getTransactionsByCanteen(settlement.canteenId)
      .filter(
        (t) =>
          t.type === "payment" &&
          t.status === "success" &&
          getWibDateKey(t.createdAt) === dateKey
      )
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );

    const processedByUser = settlement.processedBy
      ? store.getUserById(settlement.processedBy)
      : undefined;

    const pdfBytes = await generateSettlementInvoicePdf({
      settlement,
      canteen,
      transactions: dayTransactions,
      processedByName: processedByUser?.fullName || "Pengurus Koperasi Sekolah",
    });

    const safeRef = settlement.referenceNumber.replace(/[^a-zA-Z0-9-_]/g, "");
    const fileName = `Invoice-Pencairan-${safeRef}.pdf`;

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${forceDownload ? "attachment" : "inline"}; filename="${fileName}"`,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  });
}
