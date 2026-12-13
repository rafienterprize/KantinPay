import crypto from "crypto";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Canteen, MerchantSettlement, Transaction } from "@/types";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function getSigningSecret(): string {
  return (
    process.env.JWT_SECRET?.trim() ||
    process.env.WHATSAPP_BOT_BRIDGE_KEY?.trim() ||
    "kantinpay-settlement-invoice-secret-2026"
  );
}

export function signSettlementInvoiceToken(settlementId: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`settlement-invoice:${settlementId}`)
    .digest("hex")
    .slice(0, 32);
}

export function verifySettlementInvoiceToken(
  settlementId: string,
  token: string | null | undefined
): boolean {
  if (!token) return false;
  const expected = signSettlementInvoiceToken(settlementId);
  if (token.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

export function buildSettlementInvoiceUrl(
  settlementId: string,
  origin?: string
): string {
  const base =
    origin?.replace(/\/+$/, "") ||
    process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
    "https://kantinpaystemba.my.id";
  const token = signSettlementInvoiceToken(settlementId);
  return `${base}/api/settlement/invoice/${encodeURIComponent(settlementId)}?token=${token}`;
}

function safeAscii(text: string): string {
  return String(text || "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function fmtRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

function fmtWibDateTime(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const wib = new Date(valid.getTime() + WIB_OFFSET_MS);
  const months = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
  ];
  const dd = String(wib.getUTCDate()).padStart(2, "0");
  const mm = months[wib.getUTCMonth()] || "Jan";
  const yyyy = wib.getUTCFullYear();
  const hh = String(wib.getUTCHours()).padStart(2, "0");
  const min = String(wib.getUTCMinutes()).padStart(2, "0");
  return `${dd} ${mm} ${yyyy}, ${hh}:${min} WIB`;
}

function fmtWibTime(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "-";
  const wib = new Date(d.getTime() + WIB_OFFSET_MS);
  const hh = String(wib.getUTCHours()).padStart(2, "0");
  const min = String(wib.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${min}`;
}

export async function generateSettlementInvoicePdf(params: {
  settlement: MerchantSettlement;
  canteen?: Canteen;
  transactions: Transaction[];
  processedByName?: string;
}): Promise<Uint8Array> {
  const { settlement, canteen, transactions, processedByName } = params;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Invoice Pencairan ${settlement.referenceNumber}`);
  pdfDoc.setAuthor("KantinPay — Koperasi Sekolah");
  pdfDoc.setSubject(`Bukti Pencairan Dana ${settlement.canteenName}`);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // A4 Portrait: 595.28 x 841.89 pt
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;

  const page = pdfDoc.addPage([pageWidth, pageHeight]);

  // KantinPay Palette
  const skyBlue = rgb(0.36, 0.75, 0.97); // #5CC0F7
  const deepBlue = rgb(0.01, 0.52, 0.78); // #0284C7
  const lightBlueBg = rgb(0.92, 0.97, 1.0); // #EBF7FF
  const slate900 = rgb(0.06, 0.09, 0.16);
  const slate600 = rgb(0.28, 0.33, 0.41);
  const slate400 = rgb(0.58, 0.64, 0.72);
  const borderGray = rgb(0.86, 0.89, 0.93);
  const white = rgb(1, 1, 1);

  // 1. Top Header Banner
  const headerH = 92;
  page.drawRectangle({
    x: 0,
    y: pageHeight - headerH,
    width: pageWidth,
    height: headerH,
    color: skyBlue,
  });

  page.drawText("KantinPay", {
    x: margin,
    y: pageHeight - 40,
    size: 24,
    font: fontBold,
    color: white,
  });
  page.drawText("KOPERASI SEKOLAH DIGITAL — EKOSISTEM PEMBAYARAN KANTIN", {
    x: margin,
    y: pageHeight - 58,
    size: 8.5,
    font: fontBold,
    color: rgb(0.94, 0.98, 1),
  });
  page.drawText("kantinpaystemba.my.id", {
    x: margin,
    y: pageHeight - 72,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.94, 0.98, 1),
  });

  // Right title in header
  const invoiceTitle = "INVOICE PENCAIRAN";
  const invTitleW = fontBold.widthOfTextAtSize(invoiceTitle, 16);
  page.drawText(invoiceTitle, {
    x: pageWidth - margin - invTitleW,
    y: pageHeight - 42,
    size: 16,
    font: fontBold,
    color: white,
  });

  const statusText =
    settlement.status === "settled"
      ? "STATUS: SELESAI CAIR (SETTLED)"
      : settlement.status === "processing"
      ? "STATUS: SEDANG DIPROSES"
      : "STATUS: MENUNGGU PENCAIRAN";
  const statusW = fontBold.widthOfTextAtSize(statusText, 9);
  page.drawText(statusText, {
    x: pageWidth - margin - statusW,
    y: pageHeight - 60,
    size: 9,
    font: fontBold,
    color: white,
  });

  let y = pageHeight - headerH - 28;

  // 2. Two-Column Metadata Block
  const colRightX = margin + contentWidth * 0.54;

  page.drawText("KEPADA MITRA KANTIN", {
    x: margin,
    y,
    size: 8,
    font: fontBold,
    color: deepBlue,
  });
  page.drawText("DETAIL DOKUMEN", {
    x: colRightX,
    y,
    size: 8,
    font: fontBold,
    color: deepBlue,
  });

  y -= 18;
  page.drawText(safeAscii(settlement.canteenName), {
    x: margin,
    y,
    size: 13,
    font: fontBold,
    color: slate900,
  });
  page.drawText(`No. Referensi : ${safeAscii(settlement.referenceNumber)}`, {
    x: colRightX,
    y,
    size: 9.5,
    font: fontBold,
    color: slate900,
  });

  y -= 15;
  page.drawText(`Pemilik : ${safeAscii(canteen?.ownerName || "-")}`, {
    x: margin,
    y,
    size: 9.5,
    font: fontRegular,
    color: slate600,
  });
  page.drawText(`Tanggal Rekap : ${safeAscii(settlement.settlementDate)}`, {
    x: colRightX,
    y,
    size: 9.5,
    font: fontRegular,
    color: slate600,
  });

  y -= 14;
  page.drawText(`WhatsApp: ${safeAscii(canteen?.whatsappNumber || "-")}`, {
    x: margin,
    y,
    size: 9.5,
    font: fontRegular,
    color: slate600,
  });
  page.drawText(
    `Waktu Cair    : ${fmtWibDateTime(settlement.settledAt || settlement.createdAt)}`,
    {
      x: colRightX,
      y,
      size: 9.5,
      font: fontRegular,
      color: slate600,
    }
  );

  y -= 14;
  page.drawText(`Kategori: ${safeAscii(canteen?.category || "Kantin Sekolah")}`, {
    x: margin,
    y,
    size: 9.5,
    font: fontRegular,
    color: slate600,
  });
  page.drawText(
    `Diproses Oleh : ${safeAscii(processedByName || "Pengurus Koperasi Sekolah")}`,
    {
      x: colRightX,
      y,
      size: 9.5,
      font: fontRegular,
      color: slate600,
    }
  );

  y -= 24;

  // 3. Summary Highlight Box
  const boxH = 62;
  page.drawRectangle({
    x: margin,
    y: y - boxH,
    width: contentWidth,
    height: boxH,
    color: lightBlueBg,
    borderColor: skyBlue,
    borderWidth: 1,
  });

  page.drawText("TOTAL DANA DICAIRKAN", {
    x: margin + 16,
    y: y - 20,
    size: 8.5,
    font: fontBold,
    color: deepBlue,
  });
  page.drawText(fmtRupiah(settlement.totalAmount), {
    x: margin + 16,
    y: y - 46,
    size: 20,
    font: fontBold,
    color: slate900,
  });

  const txCountLabel = "JUMLAH TRANSAKSI";
  const txCountLabelW = fontBold.widthOfTextAtSize(txCountLabel, 8.5);
  page.drawText(txCountLabel, {
    x: margin + contentWidth - 16 - txCountLabelW,
    y: y - 20,
    size: 8.5,
    font: fontBold,
    color: deepBlue,
  });
  const txCountVal = `${settlement.transactionCount} Transaksi`;
  const txCountValW = fontBold.widthOfTextAtSize(txCountVal, 15);
  page.drawText(txCountVal, {
    x: margin + contentWidth - 16 - txCountValW,
    y: y - 44,
    size: 15,
    font: fontBold,
    color: slate900,
  });

  y -= boxH + 24;

  // 4. Daily Summary Table (Grouped by WIB date — clean & scalable even with hundreds of buyers)
  page.drawText("RINGKASAN REKAP PENCAIRAN PER TANGGAL", {
    x: margin,
    y,
    size: 9.5,
    font: fontBold,
    color: slate900,
  });
  y -= 12;

  const rowH = 24;
  // Table header background
  page.drawRectangle({
    x: margin,
    y: y - rowH,
    width: contentWidth,
    height: rowH,
    color: rgb(0.95, 0.97, 0.99),
    borderColor: borderGray,
    borderWidth: 0.75,
  });

  const colNo = margin + 10;
  const colDate = margin + 48;
  const colCount = margin + 250;
  const colAmtRight = margin + contentWidth - 12;

  const headerY = y - 16;
  page.drawText("No", { x: colNo, y: headerY, size: 8.5, font: fontBold, color: slate600 });
  page.drawText("Tanggal Operasional", {
    x: colDate,
    y: headerY,
    size: 8.5,
    font: fontBold,
    color: slate600,
  });
  page.drawText("Jumlah Transaksi", {
    x: colCount,
    y: headerY,
    size: 8.5,
    font: fontBold,
    color: slate600,
  });
  const subtotalHdrW = fontBold.widthOfTextAtSize("Subtotal Penjualan", 8.5);
  page.drawText("Subtotal Penjualan", {
    x: colAmtRight - subtotalHdrW,
    y: headerY,
    size: 8.5,
    font: fontBold,
    color: slate600,
  });

  y -= rowH;

  // Group transactions by WIB date (YYYY-MM-DD)
  const dailyMap = new Map<string, { label: string; count: number; total: number }>();
  const monthsShort = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
  ];
  for (const tx of transactions) {
    const d = new Date(tx.createdAt);
    const valid = Number.isNaN(d.getTime()) ? new Date() : d;
    const wib = new Date(valid.getTime() + WIB_OFFSET_MS);
    const key = `${wib.getUTCFullYear()}-${String(wib.getUTCMonth() + 1).padStart(2, "0")}-${String(
      wib.getUTCDate()
    ).padStart(2, "0")}`;
    const label = `${String(wib.getUTCDate()).padStart(2, "0")} ${
      monthsShort[wib.getUTCMonth()] || "Jan"
    } ${wib.getUTCFullYear()}`;
    const prev = dailyMap.get(key) || { label, count: 0, total: 0 };
    prev.count += 1;
    prev.total += tx.amount;
    dailyMap.set(key, prev);
  }

  const dailyRows = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, val]) => val);

  if (dailyRows.length === 0) {
    page.drawRectangle({
      x: margin,
      y: y - 28,
      width: contentWidth,
      height: 28,
      borderColor: borderGray,
      borderWidth: 0.5,
    });
    page.drawText("Belum ada transaksi penjualan pada periode pencairan ini.", {
      x: margin + 12,
      y: y - 18,
      size: 9,
      font: fontRegular,
      color: slate400,
    });
    y -= 28;
  } else {
    const maxDays = 14;
    const shownDays = dailyRows.slice(0, maxDays);
    shownDays.forEach((row, idx) => {
      const rY = y - rowH;
      if (idx % 2 === 1) {
        page.drawRectangle({
          x: margin,
          y: rY,
          width: contentWidth,
          height: rowH,
          color: rgb(0.985, 0.99, 0.995),
        });
      }
      page.drawLine({
        start: { x: margin, y: rY },
        end: { x: margin + contentWidth, y: rY },
        thickness: 0.5,
        color: borderGray,
      });

      const textY = rY + 8;
      const amtText = fmtRupiah(row.total);
      const amtW = fontBold.widthOfTextAtSize(amtText, 9);

      page.drawText(String(idx + 1), {
        x: colNo,
        y: textY,
        size: 9,
        font: fontRegular,
        color: slate600,
      });
      page.drawText(safeAscii(row.label), {
        x: colDate,
        y: textY,
        size: 9,
        font: fontBold,
        color: slate900,
      });
      page.drawText(`${row.count} Transaksi`, {
        x: colCount,
        y: textY,
        size: 9,
        font: fontRegular,
        color: slate600,
      });
      page.drawText(amtText, {
        x: colAmtRight - amtW,
        y: textY,
        size: 9,
        font: fontBold,
        color: slate900,
      });

      y = rY;
    });

    if (dailyRows.length > maxDays) {
      const moreDays = dailyRows.length - maxDays;
      y -= 18;
      page.drawText(
        `... dan ${moreDays} hari lainnya termasuk dalam total pencairan di bawah.`,
        {
          x: margin + 10,
          y: y + 4,
          size: 8.5,
          font: fontRegular,
          color: slate400,
        }
      );
    }
  }

  // Total Footer Row
  const totalRowH = 26;
  page.drawRectangle({
    x: margin,
    y: y - totalRowH,
    width: contentWidth,
    height: totalRowH,
    color: lightBlueBg,
    borderColor: skyBlue,
    borderWidth: 0.75,
  });
  page.drawText("TOTAL PENCAIRAN", {
    x: margin + 10,
    y: y - 17,
    size: 9.5,
    font: fontBold,
    color: deepBlue,
  });
  const totalAmtStr = fmtRupiah(settlement.totalAmount);
  const totalAmtW = fontBold.widthOfTextAtSize(totalAmtStr, 10.5);
  page.drawText(totalAmtStr, {
    x: colAmtRight - totalAmtW,
    y: y - 17,
    size: 10.5,
    font: fontBold,
    color: slate900,
  });

  // 5. Footer Legal Note
  const footerY = 48;
  page.drawLine({
    start: { x: margin, y: footerY + 20 },
    end: { x: margin + contentWidth, y: footerY + 20 },
    thickness: 0.75,
    color: borderGray,
  });
  page.drawText(
    "Dokumen ini diterbitkan otomatis oleh sistem KantinPay (kantinpaystemba.my.id) dan sah sebagai bukti pencairan dana koperasi.",
    {
      x: margin,
      y: footerY + 6,
      size: 7.5,
      font: fontRegular,
      color: slate400,
    }
  );
  page.drawText(`Dicetak pada: ${fmtWibDateTime()}`, {
    x: margin,
    y: footerY - 6,
    size: 7.5,
    font: fontRegular,
    color: slate400,
  });

  return pdfDoc.save();
}
