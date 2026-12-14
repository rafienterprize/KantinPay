export type UserRole = "student" | "teacher" | "admin" | "merchant";

export type AccountStatus = "active" | "inactive" | "suspended";

export interface User {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  whatsappNumber: string;
  studentId?: string; // NIS / Nomor Induk Siswa
  className?: string; // Kelas
  isClassLeader?: boolean; // Flag untuk ketua kelas
  nip?: string; // NIP / Nomor Induk Pegawai (untuk guru)
  department?: string; // Jurusan / Kelompok Guru (mis. Guru Normatif Adaptif, Guru SIJA, Guru TKR)
  isDepartmentCoordinator?: boolean; // Flag guru terpercaya yang bisa top-up rekan guru se-jurusan
  privacyMode?: boolean; // Mode privasi saldo & transaksi (menyembunyikan dari sesama siswa biasa)
  balance: number;
  status: AccountStatus;
  isBalanceFrozen?: boolean; // Status real-time apakah saldo akun sedang dibekukan (sistem/manual)
  balanceFreezeReason?: string | null; // Alasan kenapa saldo akun dibekukan
  manualBalanceFrozen?: boolean; // Bekuan manual oleh Admin Koperasi
  manualFreezeReason?: string | null;
  freezeOverrideAt?: string | null; // Waktu saat Admin membuka bekuan saldo sistem
  createdAt: string;
  updatedAt: string;
}

export type CanteenStatus = "active" | "closed" | "maintenance";

export interface Canteen {
  id: string;
  name: string;
  ownerName: string;
  whatsappNumber: string;
  email?: string; // Email login akun merchant yang terhubung
  merchantUserId?: string;
  description?: string;
  category?: string;
  status: CanteenStatus;
  dailyTotal: number;
  dailyCount: number;
  connectionStatus: "online" | "offline";
  whatsappNotifyEnabled?: boolean; // Opsi ON/OFF notifikasi pembayaran WA per kantin (default true)
  openTime?: string; // Jam buka harian WIB ("HH:MM", default "06:30")
  closeTime?: string; // Jam tutup harian WIB ("HH:MM", default "15:30")
  manualOverride?: "auto" | "open" | "closed"; // Default "auto" mengikuti jadwal; "open"/"closed" override manual
  manualOverrideDate?: string | null; // Tanggal WIB (YYYY-MM-DD) saat override manual aktif; otomatis kembali "auto" besoknya
  isOpenNow?: boolean; // Status buka/tutup real-time yang dihitung server
  operatingReason?: string; // Keterangan status buka/tutup real-time
  createdAt: string;
  updatedAt: string;
}

export type TransactionType = "payment" | "topup" | "settlement";
export type TransactionStatus = "success" | "pending" | "failed";

export interface Transaction {
  id: string;
  referenceNumber: string;
  studentId?: string;
  studentName?: string;
  studentNis?: string;
  studentClass?: string;
  canteenId?: string;
  canteenName?: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  description: string;
  createdAt: string;
}

export interface TopUpRecord {
  id: string;
  transactionId: string;
  studentId: string;
  studentName: string;
  studentNis: string;
  adminId: string;
  adminName: string;
  amount: number;
  previousBalance: number;
  newBalance: number;
  createdAt: string;
}

export interface ClassLeaderTopUpLog {
  id: string;
  classLeaderId: string;
  classLeaderName: string;
  className: string;
  targetStudentId: string;
  targetStudentName: string;
  targetStudentNis: string;
  amount: number;
  previousBalance: number;
  newBalance: number;
  status: "pending" | "approved" | "rejected";
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  createdAt: string;
}

export interface ClassBilling {
  className: string;
  totalBilled: number;
  paidAmount: number;
  remainingAmount: number;
  dueDays?: number; // Tenggat pembayaran kelas ke Koperasi dalam hari (default 2 hari)
  dueAt: string | null;
  isFrozen: boolean;
  lastPaymentAt?: string;
  updatedAt: string;
}

export interface PayLaterConfig {
  maxLimit: number;        // Batas maksimal PayLater per siswa (default Rp 200.000)
  baseDueDays: number;     // Batas hari awal (default 3 hari)
  reducedDueDays: number;  // Penurunan batas hari jika menambah tagihan lagi (default 2 hari)
  minDueDays: number;      // Batas hari minimum (default 1 hari)
  cooldownDays: number;    // Masa jeda setelah lunas sebelum bisa PayLater lagi (default 7 hari / 1 minggu)
}

export interface StudentPayLaterRecord {
  studentId: string;
  usedAmount: number;
  /** Cumulative PayLater amount used in the current cycle (resets to 0 next Monday 00:00 WIB or after full-limit cooldown finishes) */
  cycleUsedAmount?: number;
  /** ISO timestamp (next Monday 00:00 WIB) when cycleUsedAmount automatically resets back to 0 if no unpaid bill remains */
  cycleResetAt?: string | null;
  borrowCount: number;
  currentDueDays: number;
  customBaseDueDays?: number;
  customReducedDueDays?: number;
  customMinDueDays?: number;
  dueAt: string | null;
  isLimitLocked: boolean;
  cooldownUntil: string | null;
  updatedAt: string;
}

export interface StudentPayLaterStatus extends StudentPayLaterRecord {
  maxLimit: number;
  remainingLimit: number;
  isOverdue: boolean;
  isBalanceFrozen: boolean;
  isCooldownActive: boolean;
  cooldownRemainingDays: number;
  canUsePayLater: boolean;
  blockReason: string | null;
}

export interface PayLaterLog {
  id: string;
  studentId: string;
  studentName: string;
  studentNis: string;
  className: string;
  action: "borrow" | "repay" | "adjust_days";
  amount: number;
  remainingAfter: number;
  note: string;
  createdAt: string;
}

export type SettlementStatus = "pending" | "processing" | "settled";

export interface MerchantSettlement {
  id: string;
  canteenId: string;
  canteenName: string;
  totalAmount: number;
  transactionCount: number;
  status: SettlementStatus;
  referenceNumber: string;
  processedBy?: string;
  settlementDate: string;
  periodStart?: string;
  periodEnd?: string;
  dailyBreakdown?: Array<{ dateLabel: string; count: number; total: number }>;
  createdAt: string;
  settledAt?: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
  readAt?: string;
  createdAt: string;
}

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  balance?: number;
  studentId?: string;
  className?: string;
  isClassLeader?: boolean;
  nip?: string;
  department?: string;
  isDepartmentCoordinator?: boolean;
  whatsappNumber?: string;
  canteenId?: string;
}
