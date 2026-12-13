import crypto from "crypto";
import fs from "fs";
import path from "path";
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
    .replace(/–|—/g, "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function fmtRupiahCompact(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}

const MONTHS_FULL = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function fmtWibFullDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const wib = new Date(valid.getTime() + WIB_OFFSET_MS);
  return `${wib.getUTCDate()} ${MONTHS_FULL[wib.getUTCMonth()] || "Januari"} ${wib.getUTCFullYear()}`;
}

function fmtPeriodLabel(settlement: MerchantSettlement, transactions: Transaction[]): string {
  if (transactions.length === 0) {
    return safeAscii(settlement.settlementDate);
  }
  const sorted = [...transactions].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
  const firstWib = new Date(new Date(sorted[0].createdAt).getTime() + WIB_OFFSET_MS);
  const lastWib = new Date(
    new Date(sorted[sorted.length - 1].createdAt).getTime() + WIB_OFFSET_MS
  );
  const d1 = firstWib.getUTCDate();
  const m1 = firstWib.getUTCMonth();
  const y1 = firstWib.getUTCFullYear();
  const d2 = lastWib.getUTCDate();
  const m2 = lastWib.getUTCMonth();
  const y2 = lastWib.getUTCFullYear();

  if (d1 === d2 && m1 === m2 && y1 === y2) {
    return `${d1} ${MONTHS_FULL[m1]} ${y1}`;
  }
  if (m1 === m2 && y1 === y2) {
    return `${d1}-${d2} ${MONTHS_FULL[m1]} ${y1}`;
  }
  if (y1 === y2) {
    return `${d1} ${MONTHS_FULL[m1]} - ${d2} ${MONTHS_FULL[m2]} ${y1}`;
  }
  return `${d1} ${MONTHS_FULL[m1]} ${y1} - ${d2} ${MONTHS_FULL[m2]} ${y2}`;
}

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

/**
 * Draws a tracked (letter-spaced) text string.
 */
function drawTrackedText(
  page: ReturnType<PDFDocument["addPage"]>,
  text: string,
  opts: {
    x: number;
    y: number;
    size: number;
    font: Awaited<ReturnType<PDFDocument["embedFont"]>>;
    color: ReturnType<typeof rgb>;
    tracking: number;
  }
) {
  let cursor = opts.x;
  for (const ch of text) {
    page.drawText(ch, {
      x: cursor,
      y: opts.y,
      size: opts.size,
      font: opts.font,
      color: opts.color,
    });
    cursor += opts.font.widthOfTextAtSize(ch, opts.size) + opts.tracking;
  }
}

function measureTrackedText(
  text: string,
  size: number,
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  tracking: number
): number {
  if (!text) return 0;
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    w += font.widthOfTextAtSize(text[i], size);
    if (i < text.length - 1) w += tracking;
  }
  return w;
}

/**
 * Generates an A4 Landscape KantinPay Settlement Invoice PDF matching
 * `image/invoice-kantinpay-template.svg` 1:1.
 */
export async function generateSettlementInvoicePdf(params: {
  settlement: MerchantSettlement;
  canteen?: Canteen;
  transactions: Transaction[];
  processedByName?: string;
}): Promise<Uint8Array> {
  const { settlement, transactions } = params;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Invoice Pencairan ${settlement.referenceNumber}`);
  pdfDoc.setAuthor("KantinPay — Koperasi Sekolah");
  pdfDoc.setSubject(`Bukti Pencairan Dana ${settlement.canteenName}`);

  const serifRegular = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // A4 Landscape matching template viewBox (842.25 x 595.5 pt)
  const pageWidth = 842.25;
  const pageHeight = 595.5;
  const page = pdfDoc.addPage([pageWidth, pageHeight]);

  // Exact template colors
  const oliveTitle = hexToRgb("#39351a");
  const brownText = hexToRgb("#543b31");
  const darkHeaderBar = hexToRgb("#1d2615");
  const skyBlueBox = hexToRgb("#5fbef5");
  const deepNavy = hexToRgb("#00253b");
  const black = rgb(0, 0, 0);
  const white = rgb(1, 1, 1);

  // 1. Soft vertical gradient background border (top #c9c5cb -> bottom #5fbef5)
  const steps = 48;
  const topCol = { r: 201 / 255, g: 197 / 255, b: 203 / 255 };
  const botCol = { r: 95 / 255, g: 190 / 255, b: 245 / 255 };
  const bandH = pageHeight / steps + 0.5;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1); // 0 = bottom, 1 = top
    const r = botCol.r + (topCol.r - botCol.r) * t;
    const g = botCol.g + (topCol.g - botCol.g) * t;
    const b = botCol.b + (topCol.b - botCol.b) * t;
    page.drawRectangle({
      x: 0,
      y: i * (pageHeight / steps),
      width: pageWidth,
      height: bandH,
      color: rgb(r, g, b),
    });
  }

  // 2. Inner crisp white card sheet
  const sheetX = 43;
  const sheetY = 47;
  const sheetW = pageWidth - sheetX - 30;
  const sheetH = pageHeight - sheetY - 30;
  page.drawRectangle({
    x: sheetX,
    y: sheetY,
    width: sheetW,
    height: sheetH,
    color: white,
  });

  const leftPad = sheetX + 18;
  const rightEdge = sheetX + sheetW - 30;
  const innerW = rightEdge - leftPad;

  // 3. Header: Left KantinPay Logo + Right "KANTINPAY / INVOICE"
  try {
    const logoPath = path.join(process.cwd(), "public", "favicon-rounded.png");
    if (fs.existsSync(logoPath)) {
      const logoBytes = fs.readFileSync(logoPath);
      const logoImg = await pdfDoc.embedPng(logoBytes);
      page.drawImage(logoImg, {
        x: leftPad,
        y: sheetY + sheetH - 92,
        width: 58,
        height: 58,
      });
    }
  } catch {
    // Fallback if logo file unavailable
  }

  const brandLabel = "KANTINPAY";
  const brandW = measureTrackedText(brandLabel, 7.5, serifRegular, 2.2);
  const invLabel = "INVOICE";
  const invW = measureTrackedText(invLabel, 34, serifRegular, 1.5);
  const invX = rightEdge - invW;

  drawTrackedText(page, brandLabel, {
    x: invX + (invW - brandW) / 2,
    y: sheetY + sheetH - 44,
    size: 7.5,
    font: serifRegular,
    color: oliveTitle,
    tracking: 2.2,
  });

  drawTrackedText(page, invLabel, {
    x: invX,
    y: sheetY + sheetH - 80,
    size: 34,
    font: serifRegular,
    color: oliveTitle,
    tracking: 1.5,
  });

  // 4. Bold Black Top Divider Line
  const topLineY = sheetY + sheetH - 103;
  page.drawLine({
    start: { x: leftPad, y: topLineY },
    end: { x: rightEdge, y: topLineY },
    thickness: 1.6,
    color: black,
  });

  // 5. Two-Column Metadata Block
  const metaRow1Y = topLineY - 40;
  const metaRow2Y = topLineY - 66;
  const metaLeftValX = leftPad + 70;
  const metaRightX = leftPad + 272;
  const metaRightValX = metaRightX + 66;

  const invNoText = safeAscii(settlement.referenceNumber);
  const canteenNameText = safeAscii(settlement.canteenName);
  const tanggalText = fmtWibFullDate(settlement.settledAt || settlement.createdAt);
  const periodeText = fmtPeriodLabel(settlement, transactions);

  // Left column
  page.drawText("No. INV", {
    x: leftPad + 4,
    y: metaRow1Y,
    size: 12.5,
    font: serifRegular,
    color: brownText,
  });
  page.drawText(":", {
    x: leftPad + 60,
    y: metaRow1Y,
    size: 12.5,
    font: serifRegular,
    color: brownText,
  });
  page.drawText(invNoText, {
    x: metaLeftValX,
    y: metaRow1Y,
    size: 12.5,
    font: serifRegular,
    color: brownText,
  });

  page.drawText("Kepada", {
    x: leftPad + 4,
    y: metaRow2Y,
    size: 12.5,
    font: serifRegular,
    color: brownText,
  });
  page.drawText(":", {
    x: leftPad + 60,
    y: metaRow2Y,
    size: 12.5,
    font: serifRegular,
    color: brownText,
  });
  page.drawText(canteenNameText, {
    x: metaLeftValX,
    y: metaRow2Y,
    size: 12.5,
    font: serifRegular,
    color: brownText,
  });

  // Right column
  page.drawText("Tanggal", {
    x: metaRightX,
    y: metaRow1Y,
    size: 12.5,
    font: serifRegular,
    color: brownText,
  });
  page.drawText(":", {
    x: metaRightX + 56,
    y: metaRow1Y,
    size: 12.5,
    font: serifRegular,
    color: brownText,
  });
  page.drawText(tanggalText, {
    x: metaRightValX,
    y: metaRow1Y,
    size: 12.5,
    font: serifRegular,
    color: brownText,
  });

  page.drawText("Periode", {
    x: metaRightX,
    y: metaRow2Y,
    size: 12.5,
    font: serifRegular,
    color: brownText,
  });
  page.drawText(":", {
    x: metaRightX + 56,
    y: metaRow2Y,
    size: 12.5,
    font: serifRegular,
    color: brownText,
  });
  page.drawText(periodeText, {
    x: metaRightValX,
    y: metaRow2Y,
    size: 12.5,
    font: serifRegular,
    color: brownText,
  });

  // 6. Mid Divider Line
  const midLineY = metaRow2Y - 27;
  page.drawLine({
    start: { x: leftPad, y: midLineY },
    end: { x: rightEdge, y: midLineY },
    thickness: 0.75,
    color: brownText,
  });

  // 7. Section Heading: RINCIAN PENJUALAN
  const rincianTitleY = midLineY - 40;
  page.drawText("RINCIAN PENJUALAN", {
    x: leftPad + 4,
    y: rincianTitleY,
    size: 16.5,
    font: serifBold,
    color: brownText,
  });

  // 8. Dark Rounded Header Bar ("KETERANGAN" | "TOTAL")
  const barH = 34;
  const barY = rincianTitleY - 52;
  page.drawRectangle({
    x: leftPad,
    y: barY,
    width: innerW,
    height: barH,
    color: darkHeaderBar,
  });

  drawTrackedText(page, "KETERANGAN", {
    x: leftPad + 24,
    y: barY + 12.5,
    size: 9.5,
    font: serifRegular,
    color: white,
    tracking: 1.4,
  });

  const totalColRightX = rightEdge - 58;
  const totalHdrW = measureTrackedText("TOTAL", 9.5, serifRegular, 1.4);
  drawTrackedText(page, "TOTAL", {
    x: totalColRightX - totalHdrW - 10,
    y: barY + 12.5,
    size: 9.5,
    font: serifRegular,
    color: white,
    tracking: 1.4,
  });

  // 9. Clean 2-Row Summary Table
  const totalStr = fmtRupiahCompact(settlement.totalAmount);
  const feeStr = "Rp0";

  const row1Y = barY - 24;
  const row2Y = barY - 55;

  const salesDesc =
    settlement.transactionCount > 0
      ? `Total penjualan siswa (${settlement.transactionCount} transaksi)`
      : "Total penjualan siswa";

  page.drawText(salesDesc, {
    x: leftPad + 12,
    y: row1Y,
    size: 12,
    font: serifRegular,
    color: brownText,
  });
  const totalStrW = serifRegular.widthOfTextAtSize(totalStr, 12);
  page.drawText(totalStr, {
    x: totalColRightX - totalStrW,
    y: row1Y,
    size: 12,
    font: serifRegular,
    color: brownText,
  });

  page.drawText("Biaya layanan", {
    x: leftPad + 12,
    y: row2Y,
    size: 12,
    font: serifRegular,
    color: brownText,
  });
  const feeStrW = serifRegular.widthOfTextAtSize(feeStr, 12);
  page.drawText(feeStr, {
    x: totalColRightX - feeStrW,
    y: row2Y,
    size: 12,
    font: serifRegular,
    color: brownText,
  });

  // 10. Bottom Table Line & Subtotal Row
  const botLineY = row2Y - 18;
  page.drawLine({
    start: { x: leftPad, y: botLineY },
    end: { x: rightEdge, y: botLineY },
    thickness: 0.85,
    color: brownText,
  });

  const subtotalY = botLineY - 22;
  const subtotalLabel = "Subtotal";
  const subtotalLabelW = serifRegular.widthOfTextAtSize(subtotalLabel, 12);
  page.drawText(subtotalLabel, {
    x: totalColRightX - totalStrW - 34 - subtotalLabelW,
    y: subtotalY,
    size: 12,
    font: serifRegular,
    color: brownText,
  });
  page.drawText(totalStr, {
    x: totalColRightX - totalStrW,
    y: subtotalY,
    size: 12,
    font: serifRegular,
    color: brownText,
  });

  // 11. Bottom-Left Sky-Blue Summary Box ("TOTAL DANA DICAIRKAN" + Amount + "LUNAS / VERIFIED")
  const cardX = leftPad + 12;
  const cardY = sheetY + 12;
  const cardW = 242;
  const cardH = 98;

  page.drawRectangle({
    x: cardX,
    y: cardY,
    width: cardW,
    height: cardH,
    color: skyBlueBox,
    borderColor: deepNavy,
    borderWidth: 1.4,
  });

  const cardTitle = "TOTAL DANA DICAIRKAN";
  const cardTitleW = sansBold.widthOfTextAtSize(cardTitle, 11);
  page.drawText(cardTitle, {
    x: cardX + (cardW - cardTitleW) / 2,
    y: cardY + cardH - 25,
    size: 11,
    font: sansBold,
    color: deepNavy,
  });

  const bigAmtW = sansBold.widthOfTextAtSize(totalStr, 21);
  page.drawText(totalStr, {
    x: cardX + (cardW - bigAmtW) / 2,
    y: cardY + cardH - 53,
    size: 21,
    font: sansBold,
    color: white,
  });

  // Dark Navy Verified Badge inside the card
  const badgeW = 190;
  const badgeH = 21;
  const badgeX = cardX + (cardW - badgeW) / 2;
  const badgeY = cardY + 11;
  page.drawRectangle({
    x: badgeX,
    y: badgeY,
    width: badgeW,
    height: badgeH,
    color: deepNavy,
  });

  const badgeText =
    settlement.status === "settled"
      ? "LUNAS / VERIFIED"
      : settlement.status === "processing"
      ? "SEDANG DIPROSES"
      : "MENUNGGU CAIR";
  const badgeTextW = sansBold.widthOfTextAtSize(badgeText, 10);
  page.drawText(badgeText, {
    x: badgeX + (badgeW - badgeTextW) / 2,
    y: badgeY + 6.5,
    size: 10,
    font: sansBold,
    color: white,
  });

  return pdfDoc.save();
}
