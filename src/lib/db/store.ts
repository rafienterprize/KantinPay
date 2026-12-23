import {
  User,
  Canteen,
  Transaction,
  MerchantSettlement,
  NotificationItem,
  TopUpRecord,
  ClassLeaderTopUpLog,
  ClassBilling,
  PayLaterConfig,
  StudentPayLaterRecord,
  StudentPayLaterStatus,
  PayLaterLog,
} from "@/types";
import bcrypt from "bcryptjs";
import {
  isNeonDatabaseConfigured,
  loadNeonState,
  saveNeonState,
} from "@/lib/db/neon-persistence";
import { evaluateCanteenOperatingStatus } from "@/lib/canteen-hours";

export interface PasswordResetOtpRecord {
  userId: string;
  codeHash: string;
  expiresAt: string;
  attempts: number;
  requestCount?: number;
  cooldownUntil?: string;
  windowResetAt?: string;
}

export interface BotSessionRecord {
  step: string;
  paymentMethod?: "balance" | "paylater";
  kantinNo?: number;
  kantinId?: string;
  kantinNama?: string;
  nominal?: number;
  pendingPayLaterNominal?: number;
  topUpTargetId?: string;
  topUpTargetName?: string;
  verifyText?: string;
  newPassword?: string;
  pendingForceCancel?: boolean;
  expiresAt: string;
}

export interface PersistedStoreSnapshot {
  version: number;
  users: User[];
  canteens: Canteen[];
  transactions: Transaction[];
  topups: TopUpRecord[];
  settlements: MerchantSettlement[];
  notifications: NotificationItem[];
  classLeaderTopUpLogs: ClassLeaderTopUpLog[];
  classBillings: Record<string, Omit<ClassBilling, "isFrozen">>;
  payLaterConfig: PayLaterConfig;
  payLaterRecords: Record<string, StudentPayLaterRecord>;
  payLaterLogs: PayLaterLog[];
  passwordResetOtps?: Record<string, PasswordResetOtpRecord>;
  botSessions?: Record<string, BotSessionRecord>;
  processedBotMessageIds?: Record<string, number>;
}

// Clean production seed: ONLY the Admin Koperasi account (no dummy students, canteens, or transactions)
const adminPasswordHash = bcrypt.hashSync("admin123", 10);

const initialUsers: User[] = [
  {
    id: "usr-admin-1",
    fullName: "Admin Koperasi",
    email: "admin@kantinpay.sch.id",
    passwordHash: adminPasswordHash,
    role: "admin",
    whatsappNumber: "085742040461",
    balance: 0,
    status: "active",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
];

const initialCanteens: Canteen[] = [];
const initialTransactions: Transaction[] = [];
const initialSettlements: MerchantSettlement[] = [];
const initialNotifications: NotificationItem[] = [];

// Single state holder for live operation
class DataStore {
  private users: User[] = [...initialUsers];
  private canteens: Canteen[] = [...initialCanteens];
  private transactions: Transaction[] = [...initialTransactions];
  private topups: TopUpRecord[] = [];
  private settlements: MerchantSettlement[] = [...initialSettlements];
  private notifications: NotificationItem[] = [...initialNotifications];
  private classLeaderTopUpLogs: ClassLeaderTopUpLog[] = [];
  private classBillings: Map<string, Omit<ClassBilling, "isFrozen">> = new Map();
  private payLaterConfig: PayLaterConfig = {
    maxLimit: 200000,
    baseDueDays: 3,
    reducedDueDays: 2,
    minDueDays: 1,
    cooldownDays: 7,
  };
  private payLaterRecords: Map<string, StudentPayLaterRecord> = new Map();
  private payLaterLogs: PayLaterLog[] = [];

  private ensurePayLaterState() {
    if (!this.payLaterConfig) {
      this.payLaterConfig = {
        maxLimit: 200000,
        baseDueDays: 3,
        reducedDueDays: 2,
        minDueDays: 1,
        cooldownDays: 7,
      };
    }
    if (!this.payLaterRecords) {
      this.payLaterRecords = new Map();
    }
    if (!this.payLaterLogs) {
      this.payLaterLogs = [];
    }
  }

  // Users
  getUsers(): User[] {
    return [...this.users];
  }

  getStudents(): User[] {
    return this.users.filter((u) => u.role === "student");
  }

  getUserById(id: string): User | undefined {
    return this.users.find((u) => u.id === id);
  }

  setUserPrivacyMode(userId: string, privacyMode: boolean): User | null {
    const user = this.users.find((u) => u.id === userId);
    if (!user) return null;
    user.privacyMode = Boolean(privacyMode);
    user.updatedAt = new Date().toISOString();
    return user;
  }

  getUserByEmail(email: string): User | undefined {
    return this.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim()
    );
  }

  private normalizePhoneKey(raw: string): string {
    let digits = String(raw || "").replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("0")) digits = "62" + digits.slice(1);
    else if (digits.startsWith("8")) digits = "62" + digits;
    return digits;
  }

  getUserByWhatsapp(whatsapp: string): User | undefined {
    const target = this.normalizePhoneKey(whatsapp);
    if (!target) return undefined;
    const direct = this.users.find(
      (u) => this.normalizePhoneKey(u.whatsappNumber) === target
    );
    if (direct) return direct;
    // Also check canteen phone linked to merchantUserId
    const canteen = this.canteens.find(
      (c) => this.normalizePhoneKey(c.whatsappNumber) === target
    );
    if (canteen?.merchantUserId) {
      return this.users.find((u) => u.id === canteen.merchantUserId);
    }
    return undefined;
  }

  getUserByEmailOrPhone(identifier: string): User | undefined {
    const trimmed = String(identifier || "").trim();
    if (!trimmed) return undefined;
    if (trimmed.includes("@")) {
      return this.getUserByEmail(trimmed);
    }
    const byEmail = this.getUserByEmail(trimmed);
    if (byEmail) return byEmail;
    return this.getUserByWhatsapp(trimmed);
  }

  private passwordResetOtps: Map<string, PasswordResetOtpRecord> = new Map();

  private ensureOtpMap(): Map<string, PasswordResetOtpRecord> {
    if (!this.passwordResetOtps) {
      this.passwordResetOtps = new Map();
    }
    return this.passwordResetOtps;
  }

  setPasswordResetOtp(
    userId: string,
    codeHash: string,
    ttlMs = 5 * 60 * 1000,
    options?: { requestCount?: number; cooldownMs?: number }
  ): void {
    const map = this.ensureOtpMap();
    const now = Date.now();
    const requestCount = options?.requestCount ?? 1;
    const cooldownMs = options?.cooldownMs ?? ttlMs;
    map.set(userId, {
      userId,
      codeHash,
      expiresAt: new Date(now + ttlMs).toISOString(),
      attempts: 0,
      requestCount,
      cooldownUntil: new Date(now + cooldownMs).toISOString(),
      windowResetAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
    });
  }

  getPasswordResetOtp(userId: string): PasswordResetOtpRecord | undefined {
    return this.ensureOtpMap().get(userId);
  }

  incrementPasswordResetOtpAttempts(userId: string): number {
    const map = this.ensureOtpMap();
    const rec = map.get(userId);
    if (!rec) return 0;
    rec.attempts += 1;
    map.set(userId, rec);
    return rec.attempts;
  }

  clearPasswordResetOtp(userId: string): void {
    this.ensureOtpMap().delete(userId);
  }

  updateUserPassword(userId: string, passwordHash: string): User | null {
    const user = this.users.find((u) => u.id === userId);
    if (!user) return null;
    user.passwordHash = passwordHash;
    user.updatedAt = new Date().toISOString();
    return user;
  }

  addStudent(student: Omit<User, "id" | "role" | "createdAt" | "updatedAt">): User {
    const newUser: User = {
      id: `usr-stu-${Date.now()}`,
      role: "student",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...student,
    };
    this.users.unshift(newUser);
    return newUser;
  }

  addMerchant(merchant: Omit<User, "id" | "role" | "createdAt" | "updatedAt">): User {
    const newUser: User = {
      id: `usr-mer-${Date.now()}`,
      role: "merchant",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...merchant,
    };
    this.users.unshift(newUser);
    return newUser;
  }

  // Teachers (Guru per Jurusan / Kelompok)
  getTeachers(): User[] {
    return this.users.filter((u) => u.role === "teacher");
  }

  getTeachersByDepartment(department: string): User[] {
    return this.users.filter(
      (u) => u.role === "teacher" && (u.department || "").toLowerCase() === department.toLowerCase()
    );
  }

  getTeacherDepartments(): string[] {
    const defaults = [
      "Guru NA",
      "Guru SIJA",
      "Guru TKR",
      "Guru TKJ",
      "Guru TAV",
      "Guru TITL",
      "Guru TFLM",
      "Guru TKP",
      "Guru KGSP",
      "Guru TME",
      "Staf & TU",
    ];
    const existing = this.getTeachers()
      .map((t) => (t.department || "").trim())
      .filter(Boolean);
    return Array.from(new Set([...defaults, ...existing]));
  }

  addTeacher(teacher: Omit<User, "id" | "role" | "createdAt" | "updatedAt">): User {
    const newUser: User = {
      id: `usr-tch-${Date.now()}`,
      role: "teacher",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...teacher,
    };
    this.users.unshift(newUser);
    return newUser;
  }

  updateTeacher(id: string, updates: Partial<User>): User | null {
    const index = this.users.findIndex((u) => u.id === id && u.role === "teacher");
    if (index === -1) return null;
    this.users[index] = {
      ...this.users[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.users[index];
  }

  deleteTeacher(id: string): boolean {
    const index = this.users.findIndex((u) => u.id === id && u.role === "teacher");
    if (index === -1) return false;
    this.users.splice(index, 1);
    return true;
  }

  submitTeacherCoordinatorTopUp(params: {
    coordinatorId: string;
    targetTeacherId: string;
    amount: number;
    notes?: string;
  }): {
    success: boolean;
    message: string;
    newBalance?: number;
    log?: ClassLeaderTopUpLog;
  } {
    const coordinator = this.getUserById(params.coordinatorId);
    if (!coordinator || coordinator.role !== "teacher" || !coordinator.isDepartmentCoordinator) {
      return {
        success: false,
        message: "Hanya Guru Koordinator yang diberi izin yang dapat melakukan top-up rekan guru.",
      };
    }

    const target = this.getUserById(params.targetTeacherId);
    if (!target || target.role !== "teacher") {
      return { success: false, message: "Data guru tujuan tidak ditemukan." };
    }

    if ((coordinator.department || "") !== (target.department || "")) {
      return {
        success: false,
        message: "Anda hanya dapat melakukan top-up untuk rekan guru dalam kelompok/jurusan yang sama.",
      };
    }

    if (!Number.isFinite(params.amount) || params.amount < 1000 || params.amount > 10000000) {
      return {
        success: false,
        message: "Nominal top-up harus antara Rp 1.000 hingga Rp 10.000.000.",
      };
    }

    const balanceBefore = target.balance;
    target.balance += params.amount;
    target.updatedAt = new Date().toISOString();

    const deptLabel = coordinator.department || "Kelompok Guru";
    const tx: Transaction = {
      id: `tx-tch-topup-${Date.now()}`,
      referenceNumber: `TOP-GURU-${Date.now().toString().slice(-6)}`,
      type: "topup",
      studentId: target.id,
      studentName: target.fullName,
      amount: params.amount,
      status: "success",
      description: `Top-up oleh Koordinator ${deptLabel} (${coordinator.fullName})${params.notes ? ` — ${params.notes}` : ""}`,
      createdAt: new Date().toISOString(),
    };
    this.transactions.unshift(tx);

    const log: ClassLeaderTopUpLog = {
      id: `tlog-${Date.now()}`,
      classLeaderId: coordinator.id,
      classLeaderName: coordinator.fullName,
      className: deptLabel,
      targetStudentId: target.id,
      targetStudentName: target.fullName,
      targetStudentNis: target.nip || "-",
      amount: params.amount,
      previousBalance: balanceBefore,
      newBalance: target.balance,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    this.classLeaderTopUpLogs.unshift(log);

    this.addNotification({
      userId: target.id,
      title: "Top-Up Saldo Guru Berhasil",
      message: `Saldo Anda ditambah Rp ${params.amount.toLocaleString("id-ID")} oleh Koordinator ${deptLabel} (${coordinator.fullName}).`,
      type: "success",
    });

    this.addNotification({
      userId: "usr-admin-1",
      title: `Top-Up Guru (${deptLabel})`,
      message: `${coordinator.fullName} melakukan top-up Rp ${params.amount.toLocaleString("id-ID")} untuk ${target.fullName}.`,
      type: "info",
    });

    return {
      success: true,
      message: `Saldo ${target.fullName} berhasil ditambah Rp ${params.amount.toLocaleString("id-ID")}.`,
      newBalance: target.balance,
      log,
    };
  }

  updateCanteen(id: string, updates: Partial<Canteen>): Canteen | null {
    const index = this.canteens.findIndex((c) => c.id === id);
    if (index === -1) return null;
    this.canteens[index] = {
      ...this.canteens[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.canteens[index];
  }
  deleteStudent(id: string): boolean {
    const index = this.users.findIndex((u) => u.id === id);
    if (index === -1) return false;
    this.users.splice(index, 1);
    return true;
  }
  updateStudent(id: string, updates: Partial<User>): User | null {
    const index = this.users.findIndex((u) => u.id === id);
    if (index === -1) return null;
    this.users[index] = {
      ...this.users[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.users[index];
  }

  // Canteens
  getCanteens(): Canteen[] {
    const normPhone = (p?: string) => {
      const d = (p || "").replace(/\D/g, "");
      if (d.startsWith("0")) return `62${d.slice(1)}`;
      if (d.startsWith("8")) return `62${d}`;
      return d;
    };
    return this.canteens.map((c) => {
      const op = evaluateCanteenOperatingStatus(c);
      const canteenPhone = normPhone(c.whatsappNumber);
      const merchantUser =
        (c.merchantUserId ? this.users.find((u) => u.id === c.merchantUserId) : undefined) ||
        this.users.find(
          (u) => u.role === "merchant" && canteenPhone && normPhone(u.whatsappNumber) === canteenPhone
        );
      return {
        ...c,
        email: merchantUser?.email || c.email || "",
        openTime: op.openTime,
        closeTime: op.closeTime,
        manualOverride: op.effectiveMode,
        isOpenNow: op.isOpen,
        operatingReason: op.reason,
      };
    });
  }

  getCanteenById(id: string): Canteen | undefined {
    return this.canteens.find((c) => c.id === id);
  }

  addCanteen(canteen: Omit<Canteen, "id" | "createdAt" | "updatedAt" | "dailyTotal" | "dailyCount">): Canteen {
    const newCanteen: Canteen = {
      id: `canteen-${Date.now()}`,
      dailyTotal: 0,
      dailyCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...canteen,
    };
    this.canteens.push(newCanteen);
    return newCanteen;
  }

  deleteCanteen(id: string): boolean {
    const index = this.canteens.findIndex((c) => c.id === id);
    if (index === -1) return false;
    const [removed] = this.canteens.splice(index, 1);
    if (removed?.merchantUserId) {
      const userIdx = this.users.findIndex((u) => u.id === removed.merchantUserId);
      if (userIdx !== -1) {
        this.users.splice(userIdx, 1);
      }
    }
    return true;
  }

  // Transactions
  getTransactions(): Transaction[] {
    return [...this.transactions];
  }

  getTransactionsByStudent(studentId: string): Transaction[] {
    return this.transactions.filter((t) => t.studentId === studentId);
  }

  getTransactionsByCanteen(canteenId: string): Transaction[] {
    return this.transactions.filter((t) => t.canteenId === canteenId);
  }

  // Top Up Operation (Server-side validation & Atomic update)
  topUp(studentId: string, amount: number, adminId: string): { success: boolean; message: string; topup?: TopUpRecord; user?: User } {
    if (amount <= 0) {
      return { success: false, message: "Nominal top up harus lebih besar dari 0" };
    }
    const student = this.getUserById(studentId);
    if (!student || (student.role !== "student" && student.role !== "teacher")) {
      return { success: false, message: "Akun siswa/guru tidak ditemukan" };
    }
    if (student.status !== "active") {
      return { success: false, message: "Akun siswa sedang dinonaktifkan" };
    }

    const admin = this.getUserById(adminId) || {
      id: "usr-admin-1",
      fullName: "Pengurus Koperasi Sekolah",
    };

    const previousBalance = student.balance;
    const newBalance = previousBalance + amount;
    student.balance = newBalance;
    student.updatedAt = new Date().toISOString();

    const txId = `tx-top-${Date.now()}`;
    const txRef = `TOP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(100 + Math.random() * 900)}`;

    const transaction: Transaction = {
      id: txId,
      referenceNumber: txRef,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId,
      studentClass: student.className || student.department,
      type: "topup",
      amount: amount,
      status: "success",
      description: `Top up saldo via Koperasi Sekolah oleh ${admin.fullName}`,
      createdAt: new Date().toISOString(),
    };
    this.transactions.unshift(transaction);
    this.syncSettlementsFromCanteens();

    const topUpRecord: TopUpRecord = {
      id: `rec-${Date.now()}`,
      transactionId: txId,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId || "-",
      adminId: admin.id,
      adminName: admin.fullName,
      amount: amount,
      previousBalance: previousBalance,
      newBalance: newBalance,
      createdAt: new Date().toISOString(),
    };
    this.topups.unshift(topUpRecord);

    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: student.id,
      title: "Top-up Saldo Berhasil",
      message: `Saldo sebesar Rp${amount.toLocaleString("id-ID")} berhasil ditambahkan. Saldo saat ini: Rp${newBalance.toLocaleString("id-ID")}`,
      type: "success",
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: `Top up Rp${amount.toLocaleString("id-ID")} untuk ${student.fullName} berhasil!`,
      topup: topUpRecord,
      user: student,
    };
  }

  // Payment Operation (Server-side atomic transaction)
  processPayment(
    studentId: string,
    canteenId: string,
    amount: number,
    description?: string
  ): { success: boolean; message: string; transaction?: Transaction; remainingBalance?: number } {
    if (amount <= 0) {
      return { success: false, message: "Nominal pembayaran tidak valid" };
    }

    const student = this.getUserById(studentId);
    if (!student || (student.role !== "student" && student.role !== "teacher")) {
      return { success: false, message: "Identitas akun tidak valid" };
    }

    if (student.status !== "active") {
      return { success: false, message: "Akun siswa tidak aktif" };
    }

    // Unified freeze check (covers manual freeze, 1x24h class billing, PayLater limit/overdue, and Admin unfreeze override)
    const freezeStatus = this.getUserBalanceFreezeStatus(student.id);
    if (freezeStatus.isFrozen) {
      return {
        success: false,
        message:
          freezeStatus.reason ||
          "Saldo Anda sedang dibekukan sementara. Hubungi Admin Koperasi untuk informasi lebih lanjut.",
      };
    }

    if (student.balance < amount) {
      return {
        success: false,
        message: `Saldo tidak mencukupi. Saldo Anda Rp${student.balance.toLocaleString("id-ID")}, dibutuhkan Rp${amount.toLocaleString("id-ID")}`,
      };
    }

    const canteen = this.getCanteenById(canteenId);
    if (!canteen) {
      return { success: false, message: "Kantin tujuan tidak ditemukan" };
    }

    const opStatus = evaluateCanteenOperatingStatus(canteen);
    if (!opStatus.isOpen) {
      return {
        success: false,
        message: `Maaf, ${canteen.name} sedang tutup (${opStatus.reason}).`,
      };
    }

    if (this.hasRecentDuplicatePayment(student.id, canteen.id, amount)) {
      return {
        success: false,
        message: "Transaksi yang sama baru saja diproses beberapa detik lalu. Cek riwayat agar saldo tidak terpotong dua kali.",
      };
    }

    // Atomic execution
    student.balance -= amount;
    student.updatedAt = new Date().toISOString();

    canteen.dailyTotal += amount;
    canteen.dailyCount += 1;
    canteen.updatedAt = new Date().toISOString();

    const txRef = `KP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;
    const transaction: Transaction = {
      id: `tx-${Date.now()}`,
      referenceNumber: txRef,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId,
      studentClass: student.className || student.department,
      canteenId: canteen.id,
      canteenName: canteen.name,
      type: "payment",
      amount: amount,
      status: "success",
      description: description || `Pembayaran di ${canteen.name} (${canteen.ownerName})`,
      createdAt: new Date().toISOString(),
    };
    this.transactions.unshift(transaction);
    this.syncSettlementsFromCanteens();

    return {
      success: true,
      message: `Pembayaran sebesar Rp${amount.toLocaleString("id-ID")} di ${canteen.name} berhasil!`,
      transaction: transaction,
      remainingBalance: student.balance,
    };
  }

  private hasRecentDuplicatePayment(userId: string, canteenId: string, amount: number): boolean {
    const now = Date.now();
    return this.transactions.some(
      (t) =>
        t.type === "payment" &&
        t.status === "success" &&
        t.studentId === userId &&
        t.canteenId === canteenId &&
        t.amount === amount &&
        now - new Date(t.createdAt).getTime() < 5000
    );
  }

  private getWibDateKey(isoOrDate: string | Date = new Date()): string {
    const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(d);
    const y = parts.find((p) => p.type === "year")?.value ?? "2026";
    const m = parts.find((p) => p.type === "month")?.value ?? "01";
    const day = parts.find((p) => p.type === "day")?.value ?? "01";
    return `${y}-${m}-${day}`;
  }

  private formatWibDateLabel(date: Date = new Date()): string {
    return date.toLocaleDateString("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  private syncSettlementsFromCanteens(): void {
    const now = new Date();
    const todayKey = this.getWibDateKey(now);
    const todayLabel = this.formatWibDateLabel(now);
    const activeCanteenIds = new Set(this.canteens.map((c) => c.id));

    // Keep only settlements for existing canteens
    this.settlements = this.settlements.filter((s) => activeCanteenIds.has(s.canteenId));

    for (const canteen of this.canteens) {
      const canteenSettlements = this.settlements.filter((s) => s.canteenId === canteen.id);

      // Find the latest finalized (settled) payout for this canteen
      const settledList = canteenSettlements
        .filter((s) => s.status === "settled")
        .sort(
          (a, b) =>
            new Date(b.periodEnd || b.settledAt || b.createdAt).getTime() -
            new Date(a.periodEnd || a.settledAt || a.createdAt).getTime()
        );
      const lastSettled = settledList[0];
      const lastSettledCutoffMs = lastSettled
        ? new Date(lastSettled.periodEnd || lastSettled.settledAt || lastSettled.createdAt).getTime()
        : 0;

      // Accumulate ALL successful payments since the last settled payout (carry-over across days!)
      const unsettledPayments = this.transactions
        .filter(
          (t) =>
            t.type === "payment" &&
            t.status === "success" &&
            t.canteenId === canteen.id &&
            new Date(t.createdAt).getTime() > lastSettledCutoffMs
        )
        .sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );

      const totalAmount = unsettledPayments.reduce((sum, t) => sum + t.amount, 0);
      const transactionCount = unsettledPayments.length;

      // Consolidate any legacy unsettled records for this canteen into at most ONE active record
      const activeList = canteenSettlements
        .filter((s) => s.status !== "settled")
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      let activeRecord = activeList[0];
      if (activeList.length > 1) {
        const dropIds = new Set(activeList.slice(1).map((s) => s.id));
        this.settlements = this.settlements.filter((s) => !dropIds.has(s.id));
      }

      const settledToday =
        lastSettled &&
        this.getWibDateKey(lastSettled.settledAt || lastSettled.createdAt) === todayKey;

      // If there are NO unsettled payments and this canteen was already settled today,
      // remove any stale Rp 0 pending placeholder so today's settled card stays visible.
      if (transactionCount === 0 && settledToday) {
        if (activeRecord) {
          this.settlements = this.settlements.filter((s) => s.id !== activeRecord!.id);
        }
        continue;
      }

      // Build human-readable date / date-range label (e.g. "10 Des – 13 Des 2026" if multi-day carry-over)
      let periodLabel = todayLabel;
      let periodStart: string | undefined = undefined;
      if (unsettledPayments.length > 0) {
        const firstTx = unsettledPayments[0];
        const lastTx = unsettledPayments[unsettledPayments.length - 1];
        periodStart = firstTx.createdAt;
        const firstKey = this.getWibDateKey(firstTx.createdAt);
        const lastKey = this.getWibDateKey(lastTx.createdAt);
        if (firstKey === lastKey) {
          periodLabel = this.formatWibDateLabel(new Date(lastTx.createdAt));
        } else {
          const firstShort = new Date(firstTx.createdAt).toLocaleDateString("id-ID", {
            timeZone: "Asia/Jakarta",
            day: "2-digit",
            month: "short",
          });
          const lastFull = this.formatWibDateLabel(new Date(lastTx.createdAt));
          periodLabel = `${firstShort} – ${lastFull}`;
        }
      }

      const refSuffix =
        canteen.id.replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase() || "KNT";
      const seqNum = settledList.length + 1;

      if (!activeRecord) {
        const newId =
          seqNum === 1
            ? `stl-${canteen.id}-${todayKey}`
            : `stl-${canteen.id}-${todayKey}-${seqNum}`;
        activeRecord = {
          id: newId,
          canteenId: canteen.id,
          canteenName: canteen.name,
          totalAmount,
          transactionCount,
          status: "pending",
          referenceNumber:
            seqNum === 1
              ? `STL-${todayKey.replace(/-/g, "")}-${refSuffix}`
              : `STL-${todayKey.replace(/-/g, "")}-${refSuffix}-${seqNum}`,
          settlementDate: periodLabel,
          periodStart,
          createdAt: now.toISOString(),
        };
        this.settlements.push(activeRecord);
      } else {
        activeRecord.canteenName = canteen.name;
        activeRecord.totalAmount = totalAmount;
        activeRecord.transactionCount = transactionCount;
        activeRecord.settlementDate = periodLabel;
        activeRecord.periodStart = periodStart;
      }
    }
  }

  // Settlements — returns 1 current active/settled card per canteen for Admin Rekap Pencairan
  getSettlements(): MerchantSettlement[] {
    this.syncSettlementsFromCanteens();
    const result: MerchantSettlement[] = [];
    for (const canteen of this.canteens) {
      const list = this.settlements.filter((s) => s.canteenId === canteen.id);
      const active = list.find((s) => s.status !== "settled");
      if (active) {
        result.push(active);
        continue;
      }
      const latestSettled = list
        .filter((s) => s.status === "settled")
        .sort(
          (a, b) =>
            new Date(b.settledAt || b.createdAt).getTime() -
            new Date(a.settledAt || a.createdAt).getTime()
        )[0];
      if (latestSettled) {
        result.push(latestSettled);
      }
    }
    return result.sort(
      (a, b) => b.totalAmount - a.totalAmount || a.canteenName.localeCompare(b.canteenName)
    );
  }

  getSettlementById(id: string): MerchantSettlement | undefined {
    this.syncSettlementsFromCanteens();
    return this.settlements.find((s) => s.id === id);
  }

  getSettlementsByCanteen(canteenId: string): MerchantSettlement[] {
    this.syncSettlementsFromCanteens();
    return this.settlements
      .filter((s) => s.canteenId === canteenId)
      .sort(
        (a, b) =>
          new Date(b.settledAt || b.createdAt).getTime() -
          new Date(a.settledAt || a.createdAt).getTime()
      )
      .slice(0, 14);
  }

  getTransactionsForSettlement(settlement: MerchantSettlement): Transaction[] {
    const canteenTxs = this.transactions
      .filter(
        (t) =>
          t.type === "payment" &&
          t.status === "success" &&
          t.canteenId === settlement.canteenId
      )
      .sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );

    if (settlement.status === "settled") {
      const endMs = new Date(
        settlement.periodEnd || settlement.settledAt || settlement.createdAt
      ).getTime();
      const startMs = settlement.periodStart
        ? new Date(settlement.periodStart).getTime()
        : 0;
      return canteenTxs.filter((t) => {
        const ms = new Date(t.createdAt).getTime();
        return ms >= startMs && ms <= endMs;
      });
    }

    // Active unsettled settlement: all payments after the previous settled payout
    const prevSettled = this.settlements
      .filter((s) => s.canteenId === settlement.canteenId && s.status === "settled")
      .sort(
        (a, b) =>
          new Date(b.periodEnd || b.settledAt || b.createdAt).getTime() -
          new Date(a.periodEnd || a.settledAt || a.createdAt).getTime()
      )[0];
    const cutoffMs = prevSettled
      ? new Date(prevSettled.periodEnd || prevSettled.settledAt || prevSettled.createdAt).getTime()
      : 0;

    return canteenTxs.filter((t) => new Date(t.createdAt).getTime() > cutoffMs);
  }

  updateSettlementStatus(id: string, status: "pending" | "processing" | "settled", adminId: string): MerchantSettlement | null {
    this.syncSettlementsFromCanteens();
    const stl = this.settlements.find((s) => s.id === id);
    if (!stl) return null;
    stl.status = status;
    if (status === "settled") {
      const nowIso = new Date().toISOString();
      stl.settledAt = nowIso;
      stl.periodEnd = nowIso;
      stl.processedBy = adminId;
    }
    return stl;
  }

  // Analytics & KPIs
  getKPIs() {
    const students = this.getStudents();
    const totalStudents = students.length;
    const totalStudentBalance = students.reduce((acc, curr) => acc + curr.balance, 0);
    const payments = this.transactions.filter((t) => t.type === "payment" && t.status === "success");
    const totalTransactions = payments.length;
    const totalTransactionValue = payments.reduce((acc, curr) => acc + curr.amount, 0);

    return {
      totalStudents,
      totalStudentBalance,
      totalTransactions,
      totalTransactionValue,
    };
  }

  // Notifications
  getNotifications(): NotificationItem[] {
    return [...this.notifications];
  }

  getNotificationsByUser(userId: string): NotificationItem[] {
    return this.notifications.filter((n) => n.userId === userId).slice(0, 30);
  }

  getUnreadNotificationCount(userId: string): number {
    return this.notifications.filter((n) => n.userId === userId && !n.readAt).length;
  }

  markNotificationsRead(userId: string): number {
    const now = new Date().toISOString();
    let count = 0;
    for (const n of this.notifications) {
      if (n.userId === userId && !n.readAt) {
        n.readAt = now;
        count += 1;
      }
    }
    return count;
  }

  clearNotifications(userId: string): number {
    const before = this.notifications.length;
    this.notifications = this.notifications.filter((n) => n.userId !== userId);
    return before - this.notifications.length;
  }

  addNotification(params: {
    userId: string;
    title: string;
    message: string;
    type?: "info" | "success" | "warning";
  }): NotificationItem {
    const item: NotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type || "info",
      createdAt: new Date().toISOString(),
    };
    this.notifications.unshift(item);
    if (this.notifications.length > 200) {
      this.notifications = this.notifications.slice(0, 200);
    }
    return item;
  }

  // Class Leader Top-Up Logs
  getClassLeaderTopUpLogs(): ClassLeaderTopUpLog[] {
    return [...this.classLeaderTopUpLogs];
  }

  getPendingClassLeaderTopUps(): ClassLeaderTopUpLog[] {
    return this.classLeaderTopUpLogs.filter((log) => log.status === "pending");
  }

  // Class Billing & Configurable Deadline (Default 2 Hari) Freeze Management
  getClassBilling(className: string): ClassBilling {
    if (!(this.classBillings instanceof Map)) {
      this.classBillings = new Map();
    }
    const existing = this.classBillings.get(className);
    if (!existing) {
      return {
        className,
        totalBilled: 0,
        paidAmount: 0,
        remainingAmount: 0,
        dueDays: 2,
        dueAt: null,
        isFrozen: false,
        updatedAt: new Date().toISOString(),
      };
    }
    const isFrozen =
      existing.remainingAmount > 0 &&
      existing.dueAt !== null &&
      Date.now() > new Date(existing.dueAt).getTime();

    return {
      ...existing,
      dueDays: existing.dueDays ?? 2,
      isFrozen,
    };
  }

  setClassBillingDueDays(
    className: string,
    dueDays: number
  ): { success: boolean; message: string; billing?: ClassBilling } {
    if (!(this.classBillings instanceof Map)) {
      this.classBillings = new Map();
    }
    const clampedDays = Math.max(1, Math.min(30, Math.floor(Number(dueDays))));
    if (!clampedDays || Number.isNaN(clampedDays)) {
      return { success: false, message: "Masukkan jumlah hari tenggat yang valid (1–30 hari)." };
    }

    const current = this.getClassBilling(className);
    const oldDays = current.dueDays ?? 2;
    const now = new Date().toISOString();

    let nextDueAt = current.dueAt;
    if (current.remainingAmount > 0) {
      if (current.dueAt) {
        const deltaMs = (clampedDays - oldDays) * 24 * 60 * 60 * 1000;
        nextDueAt = new Date(
          Math.max(Date.now() + 60 * 60 * 1000, new Date(current.dueAt).getTime() + deltaMs)
        ).toISOString();
      } else {
        nextDueAt = new Date(Date.now() + clampedDays * 24 * 60 * 60 * 1000).toISOString();
      }
    }

    this.classBillings.set(className, {
      className,
      totalBilled: current.totalBilled,
      paidAmount: current.paidAmount,
      remainingAmount: current.remainingAmount,
      dueDays: clampedDays,
      dueAt: nextDueAt,
      lastPaymentAt: current.lastPaymentAt,
      updatedAt: now,
    });

    return {
      success: true,
      message: `Tenggat tagihan kelas ${className} ke Koperasi diatur menjadi ${clampedDays} hari.`,
      billing: this.getClassBilling(className),
    };
  }

  getAllClassBillings(): ClassBilling[] {
    if (!(this.classBillings instanceof Map)) {
      this.classBillings = new Map();
    }
    return Array.from(this.classBillings.keys()).map((cls) => this.getClassBilling(cls));
  }

  isClassFrozen(className?: string): boolean {
    if (!className) return false;
    return this.getClassBilling(className).isFrozen;
  }

  payClassBilling(
    className: string,
    amount?: number,
    adminId = "usr-admin-1"
  ): { success: boolean; message: string; billing?: ClassBilling } {
    const current = this.getClassBilling(className);
    if (current.remainingAmount <= 0) {
      return { success: false, message: `Kelas ${className} tidak memiliki tagihan tertunggak.` };
    }

    const payAmount =
      amount === undefined || amount >= current.remainingAmount
        ? current.remainingAmount
        : Math.floor(amount);

    if (payAmount <= 0) {
      return { success: false, message: "Nominal pembayaran harus lebih besar dari Rp 0." };
    }

    const newPaid = current.paidAmount + payAmount;
    const newRemaining = Math.max(0, current.remainingAmount - payAmount);
    const isSettled = newRemaining === 0;
    const now = new Date().toISOString();

    this.classBillings.set(className, {
      className,
      totalBilled: isSettled ? 0 : current.totalBilled,
      paidAmount: isSettled ? 0 : newPaid,
      remainingAmount: newRemaining,
      dueDays: current.dueDays ?? 2,
      dueAt: isSettled ? null : current.dueAt,
      lastPaymentAt: now,
      updatedAt: now,
    });

    // If fully settled, mark pending top-up logs for this class as approved
    if (isSettled) {
      for (const log of this.classLeaderTopUpLogs) {
        if (log.className === className && log.status === "pending") {
          log.status = "approved";
          log.approvedBy = adminId;
          log.approvedAt = now;
        }
      }
    }

    // Notify class leader
    const classLeader = this.users.find(
      (u) => u.role === "student" && u.className === className && u.isClassLeader
    );
    if (classLeader) {
      this.notifications.unshift({
        id: `notif-bill-${Date.now()}`,
        userId: classLeader.id,
        title: isSettled ? "Tagihan Kelas Lunas" : "Pembayaran Sebagian Diterima",
        message: isSettled
          ? `Setoran tagihan kelas ${className} sebesar Rp${payAmount.toLocaleString("id-ID")} telah diterima Koperasi. Saldo kelas aktif normal kembali.`
          : `Setoran sebesar Rp${payAmount.toLocaleString("id-ID")} dicatat Koperasi. Sisa tagihan kelas ${className}: Rp${newRemaining.toLocaleString("id-ID")}.`,
        type: "success",
        createdAt: now,
      });
    }

    const updatedBilling = this.getClassBilling(className);
    return {
      success: true,
      message: isSettled
        ? `Tagihan kelas ${className} telah LUNAS (Rp${payAmount.toLocaleString("id-ID")}). Saldo kelas otomatis aktif kembali!`
        : `Pembayaran sebagian Rp${payAmount.toLocaleString("id-ID")} berhasil dicatat. Sisa tagihan: Rp${newRemaining.toLocaleString("id-ID")}.`,
      billing: updatedBilling,
    };
  }

  createClassLeaderTopUpLog(data: Omit<ClassLeaderTopUpLog, "id" | "createdAt">): ClassLeaderTopUpLog {
    const now = new Date().toISOString();
    const targetStudent = this.getUserById(data.targetStudentId);

    // Immediately credit target student's balance so they can use it within 1x24h window
    if (targetStudent && targetStudent.role === "student") {
      targetStudent.balance += data.amount;
      targetStudent.updatedAt = now;

      // Record transaction
      this.transactions.unshift({
        id: `tx-cltop-${Date.now()}`,
        referenceNumber: `CLTOP-${now.slice(0, 10).replace(/-/g, "")}-${Math.floor(100 + Math.random() * 900)}`,
        studentId: targetStudent.id,
        studentName: targetStudent.fullName,
        studentNis: targetStudent.studentId,
        type: "topup",
        amount: data.amount,
        status: "success",
        description: `Top-up oleh Ketua Kelas ${data.classLeaderName} (${data.className})`,
        createdAt: now,
      });

      // Notify target student
      this.notifications.unshift({
        id: `notif-stu-${Date.now()}`,
        userId: targetStudent.id,
        title: "Top-Up Saldo Masuk",
        message: `Saldo Rp${data.amount.toLocaleString("id-ID")} ditambahkan oleh Ketua Kelas ${data.classLeaderName}. Saldo saat ini: Rp${targetStudent.balance.toLocaleString("id-ID")}.`,
        type: "success",
        createdAt: now,
      });
    }

    // Update class billing & set deadline (default 2 hari, or custom admin setting) if not already set
    if (!(this.classBillings instanceof Map)) {
      this.classBillings = new Map();
    }
    const existingBill = this.classBillings.get(data.className);
    const dueDays = existingBill?.dueDays ?? 2;
    const deadlineIso = new Date(Date.now() + dueDays * 24 * 60 * 60 * 1000).toISOString();

    this.classBillings.set(data.className, {
      className: data.className,
      totalBilled: (existingBill?.totalBilled || 0) + data.amount,
      paidAmount: existingBill?.paidAmount || 0,
      remainingAmount: (existingBill?.remainingAmount || 0) + data.amount,
      dueDays,
      dueAt: existingBill && existingBill.remainingAmount > 0 && existingBill.dueAt
        ? existingBill.dueAt
        : deadlineIso,
      lastPaymentAt: existingBill?.lastPaymentAt,
      updatedAt: now,
    });

    const newLog: ClassLeaderTopUpLog = {
      id: `cltop-${Date.now()}`,
      ...data,
      createdAt: now,
    };
    this.classLeaderTopUpLogs.unshift(newLog);

    // Create notification for admin
    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: "usr-admin-1", // Admin user ID
      title: `Log Top-Up Ketua Kelas (Tenggat ${dueDays} Hari)`,
      message: `${data.classLeaderName} (Kelas ${data.className}) melakukan top-up Rp${data.amount.toLocaleString("id-ID")} untuk ${data.targetStudentName} (NIS: ${data.targetStudentNis}). Masuk tagihan kelas ke Koperasi.`,
      type: "info",
      createdAt: now,
    });

    return newLog;
  }

  approveClassLeaderTopUp(logId: string, adminId: string): { success: boolean; message: string; log?: ClassLeaderTopUpLog } {
    const log = this.classLeaderTopUpLogs.find((l) => l.id === logId);
    if (!log) {
      return { success: false, message: "Log tidak ditemukan" };
    }

    if (log.status !== "pending") {
      return { success: false, message: "Log sudah diproses sebelumnya" };
    }

    // Approve marks the billing settled for this log's amount (balance was already credited upon top-up)
    const student = this.getUserById(log.targetStudentId);
    if (!student || student.role !== "student") {
      return { success: false, message: "Siswa tidak ditemukan" };
    }

    // Reduce class billing by this log's amount
    this.payClassBilling(log.className, log.amount, adminId);

    // Update log status
    log.status = "approved";
    log.approvedBy = adminId;
    log.approvedAt = new Date().toISOString();

    // Create notification for student
    this.notifications.unshift({
      id: `notif-${Date.now()}-student`,
      userId: student.id,
      title: "Top-Up Saldo Berhasil",
      message: `Saldo sebesar Rp${log.amount.toLocaleString("id-ID")} berhasil ditambahkan oleh ketua kelas ${log.classLeaderName}. Saldo saat ini: Rp${student.balance.toLocaleString("id-ID")}`,
      type: "success",
      createdAt: new Date().toISOString(),
    });

    // Create notification for class leader
    const classLeader = this.getUserById(log.classLeaderId);
    if (classLeader) {
      this.notifications.unshift({
        id: `notif-${Date.now()}-leader`,
        userId: classLeader.id,
        title: "Top-Up Disetujui",
        message: `Top-up untuk ${log.targetStudentName} sebesar Rp${log.amount.toLocaleString("id-ID")} telah disetujui oleh koperasi.`,
        type: "success",
        createdAt: new Date().toISOString(),
      });
    }

    return {
      success: true,
      message: `Top-up untuk ${log.targetStudentName} sebesar Rp${log.amount.toLocaleString("id-ID")} berhasil disetujui!`,
      log,
    };
  }

  rejectClassLeaderTopUp(logId: string, adminId: string, reason?: string): { success: boolean; message: string; log?: ClassLeaderTopUpLog } {
    const log = this.classLeaderTopUpLogs.find((l) => l.id === logId);
    if (!log) {
      return { success: false, message: "Log tidak ditemukan" };
    }

    if (log.status !== "pending") {
      return { success: false, message: "Log sudah diproses sebelumnya" };
    }

    // Update log status
    log.status = "rejected";
    log.approvedBy = adminId;
    log.approvedAt = new Date().toISOString();
    if (reason) {
      log.rejectionReason = reason;
    }

    // Create notification for class leader
    const classLeader = this.getUserById(log.classLeaderId);
    if (classLeader) {
      this.notifications.unshift({
        id: `notif-${Date.now()}-leader`,
        userId: classLeader.id,
        title: "Top-Up Ditolak",
        message: `Top-up untuk ${log.targetStudentName} sebesar Rp${log.amount.toLocaleString("id-ID")} ditolak oleh koperasi.${reason ? ` Alasan: ${reason}` : ""}`,
        type: "error",
        createdAt: new Date().toISOString(),
      });
    }

    return {
      success: true,
      message: `Top-up untuk ${log.targetStudentName} berhasil ditolak.`,
      log,
    };
  }

  // Ensure newly added seed users (including merchant accounts) & transactions are synced into existing HMR singleton
  syncSeedData() {
    for (const seedUser of initialUsers) {
      if (!this.users.some((u) => u.id === seedUser.id || u.email === seedUser.email)) {
        this.users.push({ ...seedUser });
      }
    }
    for (const seedTx of initialTransactions) {
      if (!this.transactions.some((t) => t.id === seedTx.id)) {
        this.transactions.push({ ...seedTx });
      }
    }

    this.ensurePayLaterState();
  }

  // =========================================================================
  // UNIFIED BALANCE FREEZE STATUS & ADMIN UNLOCK (SISWA & GURU)
  // =========================================================================

  getUserBalanceFreezeStatus(userId: string): {
    isFrozen: boolean;
    reason: string | null;
  } {
    const user = this.getUserById(userId);
    if (!user) return { isFrozen: false, reason: null };

    if (user.manualBalanceFrozen) {
      return {
        isFrozen: true,
        reason:
          user.manualFreezeReason ||
          "Saldo akun dibekukan sementara oleh Admin Koperasi.",
      };
    }

    if (user.status === "suspended") {
      return {
        isFrozen: true,
        reason: "Akun sedang dinonaktifkan sementara oleh Admin Koperasi.",
      };
    }

    // If Admin explicitly unlocked a system freeze within the last 7 days, respect Admin override
    if (user.freezeOverrideAt) {
      const overrideMs = new Date(user.freezeOverrideAt).getTime();
      if (!Number.isNaN(overrideMs) && Date.now() - overrideMs < 7 * 24 * 60 * 60 * 1000) {
        return { isFrozen: false, reason: null };
      }
    }

    if (user.role === "student") {
      if (user.className && this.isClassFrozen(user.className)) {
        const billing = this.getClassBilling(user.className);
        return {
          isFrozen: true,
          reason: `Saldo kelas ${user.className} dibekukan otomatis oleh sistem karena tagihan setoran Ketua Kelas sebesar Rp ${billing.remainingAmount.toLocaleString("id-ID")} melewati batas 1x24 jam.`,
        };
      }

      const pl = this.getStudentPayLater(user.id);
      if (pl.isBalanceFrozen) {
        return {
          isFrozen: true,
          reason: pl.isOverdue
            ? `Saldo dibekukan otomatis oleh sistem karena tagihan PayLater sebesar Rp ${pl.usedAmount.toLocaleString("id-ID")} telah melewati batas jatuh tempo.`
            : `Saldo dibekukan otomatis oleh sistem karena limit PayLater maksimal Rp ${pl.maxLimit.toLocaleString("id-ID")} telah tercapai.`,
        };
      }
    }

    return { isFrozen: false, reason: null };
  }

  unfreezeUserBalance(userId: string): {
    success: boolean;
    message: string;
    user?: User;
  } {
    const user = this.getUserById(userId);
    if (!user) {
      return { success: false, message: "Akun tidak ditemukan." };
    }

    user.manualBalanceFrozen = false;
    user.manualFreezeReason = null;
    if (user.status === "suspended") {
      user.status = "active";
    }
    user.freezeOverrideAt = new Date().toISOString();
    user.updatedAt = new Date().toISOString();

    // If student had PayLater lock/overdue, lift lock & grant +24h grace period while preserving debt
    if (user.role === "student") {
      this.ensurePayLaterState();
      const rec = this.payLaterRecords.get(user.id);
      if (rec) {
        rec.isLimitLocked = false;
        if (rec.usedAmount > 0 && rec.dueAt && Date.now() > new Date(rec.dueAt).getTime()) {
          rec.dueAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        }
        rec.updatedAt = new Date().toISOString();
        this.payLaterRecords.set(user.id, rec);
      }
    }

    this.notifications.unshift({
      id: `notif-unfreeze-${Date.now()}`,
      userId: user.id,
      title: "Bekuan Saldo Dibuka oleh Admin Koperasi",
      message:
        "Saldo akun KantinPay Anda telah dibuka kembali oleh Admin Koperasi dan kini dapat digunakan untuk bertransaksi.",
      type: "success",
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: `Bekuan saldo ${user.fullName} berhasil dibuka.`,
      user,
    };
  }

  // =========================================================================
  // STUDENT PAYLATER ENGINE (Per-Account Limit, Dynamic Days, Freeze & Cooldown)
  // =========================================================================

  getPayLaterConfig(): PayLaterConfig {
    this.ensurePayLaterState();
    return { ...this.payLaterConfig };
  }

  updatePayLaterConfig(updates: Partial<PayLaterConfig>): PayLaterConfig {
    this.ensurePayLaterState();
    const nextBase = Math.max(1, Math.min(30, Math.floor(updates.baseDueDays ?? this.payLaterConfig.baseDueDays)));
    const nextMin = Math.max(1, Math.min(nextBase, Math.floor(updates.minDueDays ?? this.payLaterConfig.minDueDays)));
    const nextReduced = Math.max(
      nextMin,
      Math.min(nextBase, Math.floor(updates.reducedDueDays ?? this.payLaterConfig.reducedDueDays))
    );
    const nextMaxLimit = Math.max(
      10000,
      Math.min(1000000, Math.floor(updates.maxLimit ?? this.payLaterConfig.maxLimit))
    );
    const nextCooldown = Math.max(
      1,
      Math.min(30, Math.floor(updates.cooldownDays ?? this.payLaterConfig.cooldownDays))
    );

    this.payLaterConfig = {
      maxLimit: nextMaxLimit,
      baseDueDays: nextBase,
      reducedDueDays: nextReduced,
      minDueDays: nextMin,
      cooldownDays: nextCooldown,
    };
    return { ...this.payLaterConfig };
  }

  private getNextMondayWibIso(nowMs: number = Date.now()): string {
    const WIB_OFFSET = 7 * 60 * 60 * 1000;
    const wibDate = new Date(nowMs + WIB_OFFSET);
    const dow = wibDate.getUTCDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
    const daysUntilMonday = dow === 0 ? 1 : 8 - dow;
    const nextMondayUtcMs =
      Date.UTC(
        wibDate.getUTCFullYear(),
        wibDate.getUTCMonth(),
        wibDate.getUTCDate() + daysUntilMonday,
        0,
        0,
        0,
        0
      ) - WIB_OFFSET;
    return new Date(nextMondayUtcMs).toISOString();
  }

  getStudentPayLater(studentId: string): StudentPayLaterStatus {
    this.ensurePayLaterState();
    const cfg = this.payLaterConfig;
    const now = Date.now();

    const record: StudentPayLaterRecord = this.payLaterRecords.get(studentId) || {
      studentId,
      usedAmount: 0,
      cycleUsedAmount: 0,
      cycleResetAt: null,
      borrowCount: 0,
      currentDueDays: cfg.baseDueDays,
      customBaseDueDays: cfg.baseDueDays,
      customReducedDueDays: cfg.reducedDueDays,
      customMinDueDays: cfg.minDueDays,
      dueAt: null,
      isLimitLocked: false,
      cooldownUntil: null,
      updatedAt: new Date().toISOString(),
    };

    const isOverdue = Boolean(
      record.usedAmount > 0 && record.dueAt && now > new Date(record.dueAt).getTime()
    );

    const cooldownEndMs = record.cooldownUntil ? new Date(record.cooldownUntil).getTime() : 0;
    const isCooldownActive = record.usedAmount === 0 && cooldownEndMs > now;
    const isCooldownExpired = Boolean(record.usedAmount === 0 && record.cooldownUntil && now >= cooldownEndMs);
    const cooldownRemainingDays = isCooldownActive
      ? Math.max(1, Math.ceil((cooldownEndMs - now) / (24 * 60 * 60 * 1000)))
      : 0;

    const cycleResetMs = record.cycleResetAt ? new Date(record.cycleResetAt).getTime() : 0;
    const updatedMs = record.updatedAt ? new Date(record.updatedAt).getTime() : 0;
    const isWeeklyCycleExpired = Boolean(
      record.usedAmount === 0 &&
        !isCooldownActive &&
        ((cycleResetMs > 0 && now >= cycleResetMs) ||
          (!cycleResetMs &&
            (record.cycleUsedAmount ?? 0) > 0 &&
            updatedMs > 0 &&
            now >= updatedMs + 7 * 24 * 60 * 60 * 1000))
    );

    // Cycle quota: stays deducted within the same week (e.g. 15k used & repaid -> 185k left),
    // and automatically resets back to full 200k next Monday 00:00 WIB (or after full-limit cooldown ends).
    const cycleUsedAmount =
      isCooldownExpired || isWeeklyCycleExpired
        ? 0
        : Math.max(record.usedAmount, record.cycleUsedAmount ?? record.usedAmount);

    const effectiveCycleResetAt =
      isCooldownExpired || isWeeklyCycleExpired ? null : record.cycleResetAt ?? null;

    // Real balance is frozen whenever PayLater hits max limit (or limit-locked until paid off) OR is overdue
    const isBalanceFrozen = Boolean(
      record.usedAmount > 0 &&
        (cycleUsedAmount >= cfg.maxLimit || record.isLimitLocked || isOverdue)
    );

    const remainingLimit = Math.max(0, cfg.maxLimit - cycleUsedAmount);

    let blockReason: string | null = null;
    if (isCooldownActive) {
      blockReason = `PayLater sedang masa jeda (cooldown) selama ${cooldownRemainingDays} hari lagi setelah pelunasan. Saldo asli tetap dapat digunakan.`;
    } else if (isOverdue) {
      blockReason = `Tagihan PayLater melewati batas jatuh tempo. Lunasi tagihan di Koperasi terlebih dahulu.`;
    } else if (record.isLimitLocked || cycleUsedAmount >= cfg.maxLimit) {
      blockReason = `Limit PayLater Rp${cfg.maxLimit.toLocaleString("id-ID")} telah tercapai. Lunasi seluruh tagihan hingga Rp 0 terlebih dahulu.`;
    }

    const canUsePayLater = !blockReason && remainingLimit > 0;

    return {
      ...record,
      cycleUsedAmount,
      cycleResetAt: effectiveCycleResetAt,
      maxLimit: cfg.maxLimit,
      remainingLimit,
      isOverdue,
      isBalanceFrozen,
      isCooldownActive,
      cooldownRemainingDays,
      canUsePayLater,
      blockReason,
    };
  }

  getAllStudentPayLaters(): Array<{
    student: Omit<User, "passwordHash">;
    payLater: StudentPayLaterStatus;
  }> {
    this.ensurePayLaterState();
    return [...this.getStudents(), ...this.getTeachers()]
      .map((s) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { passwordHash, ...safeStudent } = s;
        return {
          student: safeStudent,
          payLater: this.getStudentPayLater(s.id),
        };
      })
      .sort((a, b) => {
        if (b.payLater.usedAmount !== a.payLater.usedAmount) {
          return b.payLater.usedAmount - a.payLater.usedAmount;
        }
        if (b.payLater.isCooldownActive !== a.payLater.isCooldownActive) {
          return b.payLater.isCooldownActive ? 1 : -1;
        }
        return a.student.fullName.localeCompare(b.student.fullName);
      });
  }

  getPayLaterLogs(): PayLaterLog[] {
    this.ensurePayLaterState();
    return [...this.payLaterLogs];
  }

  borrowPayLater(
    studentId: string,
    canteenId: string,
    amount: number,
    description?: string
  ): {
    success: boolean;
    message: string;
    transaction?: Transaction;
    payLater?: StudentPayLaterStatus;
    remainingBalance?: number;
    balanceUsed?: number;
    payLaterAmount?: number;
  } {
    this.ensurePayLaterState();
    if (amount <= 0) {
      return { success: false, message: "Nominal pembayaran PayLater tidak valid." };
    }

    const student = this.getUserById(studentId);
    if (!student || (student.role !== "student" && student.role !== "teacher")) {
      return { success: false, message: "Akun pengguna tidak valid." };
    }

    if (student.status !== "active") {
      return { success: false, message: "Akun sedang tidak aktif." };
    }

    if (student.className && this.isClassFrozen(student.className)) {
      return {
        success: false,
        message: `Saldo kelas ${student.className} sedang dibekukan sementara karena tagihan kelas melewati batas 1x24 jam.`,
      };
    }

    // PayLater can ONLY be used when main balance is exhausted or insufficient.
    // Main balance is always consumed first, and only the remaining shortfall uses PayLater.
    if (student.balance >= amount) {
      return {
        success: false,
        message: `Saldo utama Anda (Rp${student.balance.toLocaleString("id-ID")}) masih mencukupi untuk transaksi ini. PayLater hanya dapat digunakan saat saldo utama habis atau kurang.`,
      };
    }

    const balanceUsed = Math.max(0, Math.min(student.balance, amount));
    const payLaterAmount = amount - balanceUsed;

    const status = this.getStudentPayLater(student.id);
    if (!status.canUsePayLater) {
      return {
        success: false,
        message: status.blockReason || "Fitur PayLater tidak tersedia saat ini.",
      };
    }

    if (payLaterAmount > status.remainingLimit) {
      return {
        success: false,
        message: `Kekurangan pembayaran (Rp${payLaterAmount.toLocaleString("id-ID")}) melebihi sisa limit PayLater Anda (Sisa limit: Rp${status.remainingLimit.toLocaleString("id-ID")} dari maksimal Rp${status.maxLimit.toLocaleString("id-ID")}).`,
      };
    }

    const canteen = this.getCanteenById(canteenId);
    if (!canteen) {
      return { success: false, message: "Kantin tujuan tidak ditemukan." };
    }

    const opStatus = evaluateCanteenOperatingStatus(canteen);
    if (!opStatus.isOpen) {
      return {
        success: false,
        message: `Maaf, ${canteen.name} sedang tutup (${opStatus.reason}).`,
      };
    }

    if (this.hasRecentDuplicatePayment(student.id, canteen.id, amount)) {
      return {
        success: false,
        message: "Transaksi PayLater yang sama baru saja diproses beberapa detik lalu. Cek riwayat agar tidak tercatat dua kali.",
      };
    }

    const cfg = this.payLaterConfig;
    const baseDays = status.customBaseDueDays ?? cfg.baseDueDays;
    const reducedDays = status.customReducedDueDays ?? cfg.reducedDueDays;
    const minDays = status.customMinDueDays ?? cfg.minDueDays;

    const baseCycleUsed = status.cycleUsedAmount ?? status.usedAmount;
    const nextBorrowCount = status.borrowCount + 1;
    const nextUsedAmount = status.usedAmount + payLaterAmount;
    const nextCycleUsedAmount = baseCycleUsed + payLaterAmount;
    const nextCycleResetAt =
      baseCycleUsed === 0 || !status.cycleResetAt
        ? this.getNextMondayWibIso()
        : status.cycleResetAt;

    // Dynamic deadline using per-student configured days:
    // 1st borrow = baseDays (default 3 hari)
    // 2nd borrow = reducedDays (default 2 hari)
    // 3rd+ borrow = decreases further down to minDays (default 1 hari)
    let nextDueDays = baseDays;
    if (nextBorrowCount === 2) {
      nextDueDays = reducedDays;
    } else if (nextBorrowCount >= 3) {
      nextDueDays = Math.max(minDays, reducedDays - (nextBorrowCount - 2));
    }

    const nextDueAt = new Date(
      Date.now() + nextDueDays * 24 * 60 * 60 * 1000
    ).toISOString();

    const hitLimit = nextCycleUsedAmount >= cfg.maxLimit;

    // Consume remaining main balance first (becomes Rp 0), shortfall goes to PayLater
    if (balanceUsed > 0) {
      student.balance = Math.max(0, student.balance - balanceUsed);
    }

    const updatedRecord: StudentPayLaterRecord = {
      studentId: student.id,
      usedAmount: nextUsedAmount,
      cycleUsedAmount: nextCycleUsedAmount,
      cycleResetAt: nextCycleResetAt,
      borrowCount: nextBorrowCount,
      currentDueDays: nextDueDays,
      customBaseDueDays: baseDays,
      customReducedDueDays: reducedDays,
      customMinDueDays: minDays,
      dueAt: nextDueAt,
      isLimitLocked: status.isLimitLocked || hitLimit,
      cooldownUntil: null,
      updatedAt: new Date().toISOString(),
    };

    this.payLaterRecords.set(student.id, updatedRecord);

    // Credit canteen full purchase amount immediately
    canteen.dailyTotal += amount;
    canteen.dailyCount += 1;
    canteen.updatedAt = new Date().toISOString();

    const splitPrefix =
      balanceUsed > 0
        ? `[Saldo Rp${balanceUsed.toLocaleString("id-ID")} + PayLater Rp${payLaterAmount.toLocaleString("id-ID")}]`
        : `[PayLater]`;

    const txRef = `PL-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;
    const transaction: Transaction = {
      id: `tx-pl-${Date.now()}`,
      referenceNumber: txRef,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId,
      studentClass: student.className || student.department,
      canteenId: canteen.id,
      canteenName: canteen.name,
      type: "payment",
      amount,
      status: "success",
      description: description
        ? `${splitPrefix} ${description}`
        : `${splitPrefix} Jajan di ${canteen.name}`,
      createdAt: new Date().toISOString(),
    };
    this.transactions.unshift(transaction);
    this.syncSettlementsFromCanteens();

    this.payLaterLogs.unshift({
      id: `pllog-${Date.now()}`,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId || "-",
      className: student.className || "-",
      action: "borrow",
      amount: payLaterAmount,
      remainingAfter: nextUsedAmount,
      note:
        balanceUsed > 0
          ? `PayLater Rp${payLaterAmount.toLocaleString("id-ID")} (+ Saldo Rp${balanceUsed.toLocaleString("id-ID")}) ke ${canteen.name} (Batas bayar: ${nextDueDays} hari)${hitLimit ? " — Limit mentok, saldo dibekukan" : ""}`
          : `PayLater ke ${canteen.name} (Batas bayar: ${nextDueDays} hari)${hitLimit ? " — Limit mentok, saldo dibekukan" : ""}`,
      createdAt: new Date().toISOString(),
    });

    this.notifications.unshift({
      id: `notif-pl-${Date.now()}`,
      userId: student.id,
      title: hitLimit ? "Limit PayLater Mentok (Saldo Dibekukan)" : "Pembayaran PayLater Berhasil",
      message: hitLimit
        ? `Tagihan PayLater Anda mencapai batas maksimal Rp${cfg.maxLimit.toLocaleString("id-ID")}. Saldo utama dibekukan sementara sampai tagihan PayLater dilunasi di Koperasi.`
        : balanceUsed > 0
        ? `Pembayaran Rp${amount.toLocaleString("id-ID")} di ${canteen.name} berhasil (Saldo utama Rp${balanceUsed.toLocaleString("id-ID")} + PayLater Rp${payLaterAmount.toLocaleString("id-ID")}). Total tagihan PayLater: Rp${nextUsedAmount.toLocaleString("id-ID")} (batas bayar: ${nextDueDays} hari).`
        : `PayLater Rp${payLaterAmount.toLocaleString("id-ID")} di ${canteen.name} berhasil. Total tagihan: Rp${nextUsedAmount.toLocaleString("id-ID")} (batas bayar: ${nextDueDays} hari).`,
      type: hitLimit ? "warning" : "info",
      createdAt: new Date().toISOString(),
    });

    const freshStatus = this.getStudentPayLater(student.id);

    return {
      success: true,
      message: hitLimit
        ? `Pembayaran berhasil. Limit PayLater Rp${cfg.maxLimit.toLocaleString("id-ID")} tercapai — saldo dibekukan sampai tagihan lunas.`
        : balanceUsed > 0
        ? `Pembayaran Rp${amount.toLocaleString("id-ID")} berhasil (Saldo utama Rp${balanceUsed.toLocaleString("id-ID")} + PayLater Rp${payLaterAmount.toLocaleString("id-ID")})! Batas pelunasan: ${nextDueDays} hari.`
        : `Pembayaran PayLater Rp${payLaterAmount.toLocaleString("id-ID")} di ${canteen.name} berhasil! Batas pelunasan: ${nextDueDays} hari.`,
      transaction,
      payLater: freshStatus,
      remainingBalance: student.balance,
      balanceUsed,
      payLaterAmount,
    };
  }

  repayPayLater(
    studentId: string,
    amount: number
  ): {
    success: boolean;
    message: string;
    payLater?: StudentPayLaterStatus;
  } {
    this.ensurePayLaterState();
    const student = this.getUserById(studentId);
    if (!student || (student.role !== "student" && student.role !== "teacher")) {
      return { success: false, message: "Akun tidak ditemukan." };
    }

    const current = this.getStudentPayLater(student.id);
    if (current.usedAmount <= 0) {
      return { success: false, message: `${student.fullName} tidak memiliki tagihan PayLater aktif.` };
    }

    const payAmount = Math.floor(Number(amount));
    if (!payAmount || payAmount <= 0) {
      return { success: false, message: "Masukkan nominal pembayaran yang valid." };
    }

    const applied = Math.min(current.usedAmount, payAmount);
    const remaining = Math.max(0, current.usedAmount - applied);
    const cfg = this.payLaterConfig;

    const effectiveCycleUsed = Math.max(
      current.usedAmount,
      current.cycleUsedAmount ?? current.usedAmount
    );
    const shouldTriggerCooldown =
      remaining === 0 && (current.isLimitLocked || effectiveCycleUsed >= cfg.maxLimit);
    const isWeeklyResetDue = Boolean(
      current.cycleResetAt && Date.now() >= new Date(current.cycleResetAt).getTime()
    );

    let updatedRecord: StudentPayLaterRecord;
    if (remaining === 0) {
      // Only trigger 1-week cooldown if cumulative cycle usage reached full PayLater max limit (e.g. 200k).
      // If paid off within the same week before reaching maxLimit (e.g. 15k of 200k), keep cycleUsedAmount so
      // remainingLimit stays 185k until next Monday 00:00 WIB (when it resets automatically back to 200k).
      const cooldownUntil = shouldTriggerCooldown
        ? new Date(Date.now() + cfg.cooldownDays * 24 * 60 * 60 * 1000).toISOString()
        : null;
      const shouldResetCycleNow = shouldTriggerCooldown || isWeeklyResetDue;
      updatedRecord = {
        studentId: student.id,
        usedAmount: 0,
        cycleUsedAmount: shouldResetCycleNow ? 0 : effectiveCycleUsed,
        cycleResetAt: shouldResetCycleNow
          ? null
          : current.cycleResetAt || this.getNextMondayWibIso(),
        borrowCount: shouldResetCycleNow ? 0 : current.borrowCount,
        currentDueDays: current.customBaseDueDays ?? cfg.baseDueDays,
        customBaseDueDays: current.customBaseDueDays ?? cfg.baseDueDays,
        customReducedDueDays: current.customReducedDueDays ?? cfg.reducedDueDays,
        customMinDueDays: current.customMinDueDays ?? cfg.minDueDays,
        dueAt: null,
        isLimitLocked: false,
        cooldownUntil,
        updatedAt: new Date().toISOString(),
      };
    } else {
      updatedRecord = {
        studentId: student.id,
        usedAmount: remaining,
        cycleUsedAmount: effectiveCycleUsed,
        cycleResetAt: current.cycleResetAt || this.getNextMondayWibIso(),
        borrowCount: current.borrowCount,
        currentDueDays: current.currentDueDays,
        customBaseDueDays: current.customBaseDueDays ?? cfg.baseDueDays,
        customReducedDueDays: current.customReducedDueDays ?? cfg.reducedDueDays,
        customMinDueDays: current.customMinDueDays ?? cfg.minDueDays,
        dueAt: current.dueAt,
        isLimitLocked: current.isLimitLocked,
        cooldownUntil: null,
        updatedAt: new Date().toISOString(),
      };
    }

    this.payLaterRecords.set(student.id, updatedRecord);

    this.payLaterLogs.unshift({
      id: `pllog-${Date.now()}`,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId || "-",
      className: student.className || "-",
      action: "repay",
      amount: applied,
      remainingAfter: remaining,
      note:
        remaining === 0
          ? shouldTriggerCooldown
            ? `Pelunasan penuh PayLater (mencapai limit maksimal). Saldo utama aktif kembali; PayLater cooldown ${cfg.cooldownDays} hari.`
            : `Pelunasan penuh PayLater. Saldo utama & limit PayLater langsung aktif kembali (tanpa jeda).`
          : `Pembayaran cicilan PayLater Rp${applied.toLocaleString("id-ID")}. Sisa tagihan: Rp${remaining.toLocaleString("id-ID")}.`,
      createdAt: new Date().toISOString(),
    });

    this.notifications.unshift({
      id: `notif-pl-repay-${Date.now()}`,
      userId: student.id,
      title: remaining === 0 ? "Tagihan PayLater Lunas!" : "Pembayaran PayLater Diterima",
      message:
        remaining === 0
          ? shouldTriggerCooldown
            ? `Tagihan PayLater Anda sebesar Rp${applied.toLocaleString("id-ID")} telah LUNAS! Saldo asli & top-up Anda aktif kembali. Fitur PayLater masuk masa jeda ${cfg.cooldownDays} hari.`
            : `Tagihan PayLater Anda sebesar Rp${applied.toLocaleString("id-ID")} telah LUNAS! Saldo asli & limit PayLater langsung aktif kembali tanpa masa jeda.`
          : `Koperasi mencatat pembayaran PayLater sebesar Rp${applied.toLocaleString("id-ID")}. Sisa tagihan Anda sekarang Rp${remaining.toLocaleString("id-ID")}.`,
      type: "success",
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message:
        remaining === 0
          ? shouldTriggerCooldown
            ? `PayLater ${student.fullName} LUNAS! Saldo asli aktif kembali dan PayLater masuk jeda ${cfg.cooldownDays} hari.`
            : `PayLater ${student.fullName} LUNAS! Limit PayLater langsung tersedia kembali tanpa masa jeda.`
          : `Tagihan PayLater ${student.fullName} dikurangi Rp${applied.toLocaleString("id-ID")}. Sisa tagihan: Rp${remaining.toLocaleString("id-ID")}.`,
      payLater: this.getStudentPayLater(student.id),
    };
  }

  repayPayLaterByClassLeader(
    classLeaderId: string,
    targetStudentId: string,
    amount: number
  ): {
    success: boolean;
    message: string;
    payLater?: StudentPayLaterStatus;
    billing?: ClassBilling;
  } {
    this.ensurePayLaterState();
    const leader = this.getUserById(classLeaderId);
    if (!leader || leader.role !== "student" || !leader.isClassLeader) {
      return { success: false, message: "Hanya Ketua Kelas yang dapat menerima pembayaran PayLater teman." };
    }

    const target = this.getUserById(targetStudentId);
    if (!target || target.role !== "student") {
      return { success: false, message: "Siswa tujuan tidak ditemukan." };
    }

    if (target.className !== leader.className) {
      return {
        success: false,
        message: "Anda hanya dapat menerima pembayaran PayLater untuk siswa di kelas Anda sendiri.",
      };
    }

    const currentBefore = this.getStudentPayLater(target.id);
    if (currentBefore.usedAmount <= 0) {
      return { success: false, message: `${target.fullName} tidak memiliki tagihan PayLater aktif.` };
    }

    const payAmount = Math.floor(Number(amount));
    if (!payAmount || payAmount <= 0) {
      return { success: false, message: "Masukkan nominal pembayaran yang valid." };
    }

    const applied = Math.min(currentBefore.usedAmount, payAmount);
    const repayResult = this.repayPayLater(target.id, applied);
    if (!repayResult.success) {
      return repayResult;
    }

    // Add collected cash to Class Billing (Tagihan Kelas ke Koperasi) just like Class Leader Top-Up
    const className = leader.className || "";
    if (!(this.classBillings instanceof Map)) {
      this.classBillings = new Map();
    }
    const existingBill = this.classBillings.get(className);
    const dueDays = existingBill?.dueDays ?? 2;
    const now = new Date().toISOString();
    const deadlineIso = new Date(Date.now() + dueDays * 24 * 60 * 60 * 1000).toISOString();

    this.classBillings.set(className, {
      className,
      totalBilled: (existingBill?.totalBilled || 0) + applied,
      paidAmount: existingBill?.paidAmount || 0,
      remainingAmount: (existingBill?.remainingAmount || 0) + applied,
      dueDays,
      dueAt:
        existingBill && existingBill.remainingAmount > 0 && existingBill.dueAt
          ? existingBill.dueAt
          : deadlineIso,
      lastPaymentAt: existingBill?.lastPaymentAt,
      updatedAt: now,
    });

    // Notify Admin Koperasi
    this.notifications.unshift({
      id: `notif-cl-pl-${Date.now()}`,
      userId: "usr-admin-1",
      title: `Pelunasan PayLater via Ketua Kelas (${className})`,
      message: `${leader.fullName} menerima pembayaran PayLater Rp${applied.toLocaleString("id-ID")} dari ${target.fullName}. Nominal otomatis masuk Tagihan Kelas ${className} ke Koperasi (tenggat ${dueDays} hari).`,
      type: "info",
      createdAt: now,
    });

    const billing = this.getClassBilling(className);
    const isSettled = (repayResult.payLater?.usedAmount ?? 0) === 0;

    return {
      success: true,
      message: isSettled
        ? `Pelunasan PayLater ${target.fullName} (Rp${applied.toLocaleString("id-ID")}) berhasil! Nominal masuk tagihan kelas ke Koperasi (tenggat ${dueDays} hari).`
        : `Cicilan PayLater ${target.fullName} Rp${applied.toLocaleString("id-ID")} diterima! Sisa tagihan: Rp${(repayResult.payLater?.usedAmount ?? 0).toLocaleString("id-ID")}. Masuk tagihan kelas ke Koperasi.`,
      payLater: repayResult.payLater,
      billing,
    };
  }

  adjustStudentPayLaterDays(
    studentId: string,
    deltaDays: number
  ): { success: boolean; message: string; payLater?: StudentPayLaterStatus } {
    this.ensurePayLaterState();
    const student = this.getUserById(studentId);
    if (!student || (student.role !== "student" && student.role !== "teacher")) {
      return { success: false, message: "Akun tidak ditemukan." };
    }

    const current = this.getStudentPayLater(student.id);
    if (current.usedAmount <= 0 || !current.dueAt) {
      return { success: false, message: "Akun belum memiliki tagihan PayLater aktif." };
    }

    const nextDays = Math.max(1, Math.min(30, current.currentDueDays + deltaDays));
    const currentDueMs = new Date(current.dueAt).getTime();
    const nextDueMs = Math.max(
      Date.now() + 60 * 60 * 1000,
      currentDueMs + deltaDays * 24 * 60 * 60 * 1000
    );

    const updatedRecord: StudentPayLaterRecord = {
      studentId: student.id,
      usedAmount: current.usedAmount,
      cycleUsedAmount: current.cycleUsedAmount ?? current.usedAmount,
      borrowCount: current.borrowCount,
      currentDueDays: nextDays,
      customBaseDueDays: current.customBaseDueDays,
      customReducedDueDays: current.customReducedDueDays,
      customMinDueDays: current.customMinDueDays,
      dueAt: new Date(nextDueMs).toISOString(),
      isLimitLocked: current.isLimitLocked,
      cooldownUntil: null,
      updatedAt: new Date().toISOString(),
    };
    this.payLaterRecords.set(student.id, updatedRecord);

    this.payLaterLogs.unshift({
      id: `pllog-${Date.now()}`,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId || "-",
      className: student.className || "-",
      action: "adjust_days",
      amount: 0,
      remainingAfter: current.usedAmount,
      note: `Admin mengubah batas hari PayLater (${deltaDays > 0 ? `+${deltaDays}` : deltaDays} hari → ${nextDays} hari).`,
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: `Batas pembayaran PayLater ${student.fullName} diubah menjadi ${nextDays} hari.`,
      payLater: this.getStudentPayLater(student.id),
    };
  }

  updateStudentPayLaterDays(
    studentId: string,
    settings: {
      baseDueDays: number;
      reducedDueDays: number;
      minDueDays: number;
      activeDueDays?: number;
    }
  ): { success: boolean; message: string; payLater?: StudentPayLaterStatus } {
    this.ensurePayLaterState();
    const student = this.getUserById(studentId);
    if (!student || (student.role !== "student" && student.role !== "teacher")) {
      return { success: false, message: "Akun tidak ditemukan." };
    }

    const current = this.getStudentPayLater(student.id);
    const baseDueDays = Math.max(1, Math.min(30, Math.floor(settings.baseDueDays)));
    const minDueDays = Math.max(1, Math.min(baseDueDays, Math.floor(settings.minDueDays)));
    const reducedDueDays = Math.max(
      minDueDays,
      Math.min(baseDueDays, Math.floor(settings.reducedDueDays))
    );

    let nextCurrentDueDays = current.usedAmount > 0 ? current.currentDueDays : baseDueDays;
    let nextDueAt = current.dueAt;

    if (current.usedAmount > 0 && settings.activeDueDays !== undefined) {
      const clampedActive = Math.max(1, Math.min(30, Math.floor(settings.activeDueDays)));
      const deltaDays = clampedActive - current.currentDueDays;
      nextCurrentDueDays = clampedActive;
      const baseMs = current.dueAt ? new Date(current.dueAt).getTime() : Date.now();
      nextDueAt = new Date(
        Math.max(Date.now() + 60 * 60 * 1000, baseMs + deltaDays * 24 * 60 * 60 * 1000)
      ).toISOString();
    }

    const updatedRecord: StudentPayLaterRecord = {
      studentId: student.id,
      usedAmount: current.usedAmount,
      cycleUsedAmount: current.cycleUsedAmount ?? current.usedAmount,
      borrowCount: current.borrowCount,
      currentDueDays: nextCurrentDueDays,
      customBaseDueDays: baseDueDays,
      customReducedDueDays: reducedDueDays,
      customMinDueDays: minDueDays,
      dueAt: nextDueAt,
      isLimitLocked: current.isLimitLocked,
      cooldownUntil: current.cooldownUntil,
      updatedAt: new Date().toISOString(),
    };

    this.payLaterRecords.set(student.id, updatedRecord);

    this.payLaterLogs.unshift({
      id: `pllog-${Date.now()}`,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId || "-",
      className: student.className || "-",
      action: "adjust_days",
      amount: 0,
      remainingAfter: current.usedAmount,
      note: `Admin mengatur batas hari PayLater khusus ${student.fullName}: awal ${baseDueDays} hari, nambah ${reducedDueDays} hari, min ${minDueDays} hari.`,
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: `Pengaturan batas hari PayLater untuk ${student.fullName} berhasil disimpan!`,
      payLater: this.getStudentPayLater(student.id),
    };
  }

  clearStudentPayLaterCooldown(studentId: string): {
    success: boolean;
    message: string;
    payLater?: StudentPayLaterStatus;
  } {
    this.ensurePayLaterState();
    const student = this.getUserById(studentId);
    if (!student || (student.role !== "student" && student.role !== "teacher")) {
      return { success: false, message: "Akun tidak ditemukan." };
    }
    const current = this.getStudentPayLater(student.id);
    this.payLaterRecords.set(student.id, {
      studentId: student.id,
      usedAmount: current.usedAmount,
      cycleUsedAmount: current.usedAmount === 0 ? 0 : current.cycleUsedAmount ?? current.usedAmount,
      cycleResetAt: current.usedAmount === 0 ? null : current.cycleResetAt ?? null,
      borrowCount: current.usedAmount === 0 ? 0 : current.borrowCount,
      currentDueDays: current.currentDueDays,
      customBaseDueDays: current.customBaseDueDays,
      customReducedDueDays: current.customReducedDueDays,
      customMinDueDays: current.customMinDueDays,
      dueAt: current.dueAt,
      isLimitLocked: false,
      cooldownUntil: null,
      updatedAt: new Date().toISOString(),
    });
    return {
      success: true,
      message: `Masa jeda PayLater untuk ${student.fullName} berhasil dihapus.`,
      payLater: this.getStudentPayLater(student.id),
    };
  }

  // =========================================================================
  // WHATSAPP BOT SESSION & MESSAGE DEDUPE (Persisted in Neon across serverless)
  // =========================================================================

  private botSessions: Map<string, BotSessionRecord> = new Map();
  private processedBotMessageIds: Map<string, number> = new Map();

  private ensureBotMaps() {
    if (!(this.botSessions instanceof Map)) {
      this.botSessions = new Map();
    }
    if (!(this.processedBotMessageIds instanceof Map)) {
      this.processedBotMessageIds = new Map();
    }
  }

  getBotSession(phone: string): BotSessionRecord | null {
    this.ensureBotMaps();
    const rec = this.botSessions.get(phone);
    if (!rec) return null;
    if (new Date(rec.expiresAt).getTime() <= Date.now()) {
      this.botSessions.delete(phone);
      return null;
    }
    return rec;
  }

  setBotSession(phone: string, data: Omit<BotSessionRecord, "expiresAt">, ttlSeconds = 600): void {
    this.ensureBotMaps();
    this.botSessions.set(phone, {
      ...data,
      expiresAt: new Date(Date.now() + ttlSeconds * 1000).toISOString(),
    });
  }

  clearBotSession(phone: string): void {
    this.ensureBotMaps();
    this.botSessions.delete(phone);
  }

  isBotMessageProcessed(messageId: string): boolean {
    this.ensureBotMaps();
    const exp = this.processedBotMessageIds.get(messageId);
    if (!exp) return false;
    if (exp <= Date.now()) {
      this.processedBotMessageIds.delete(messageId);
      return false;
    }
    return true;
  }

  markBotMessageProcessed(messageId: string, ttlSeconds = 3600): void {
    this.ensureBotMaps();
    this.processedBotMessageIds.set(messageId, Date.now() + ttlSeconds * 1000);
  }

  // =========================================================================
  // NEON POSTGRES PERSISTENCE (Hydrate & Persist full state across serverless)
  // =========================================================================

  exportSnapshot(): PersistedStoreSnapshot {
    this.ensurePayLaterState();
    this.ensureBotMaps();
    const billingsObj: Record<string, Omit<ClassBilling, "isFrozen">> = {};
    this.classBillings.forEach((val, key) => {
      billingsObj[key] = val;
    });
    const payLaterObj: Record<string, StudentPayLaterRecord> = {};
    this.payLaterRecords.forEach((val, key) => {
      payLaterObj[key] = val;
    });
    const otpsObj: Record<string, PasswordResetOtpRecord> = {};
    const nowMs = Date.now();
    this.ensureOtpMap().forEach((val, key) => {
      const expMs = new Date(val.expiresAt).getTime();
      const cdMs = val.cooldownUntil ? new Date(val.cooldownUntil).getTime() : 0;
      const winMs = val.windowResetAt ? new Date(val.windowResetAt).getTime() : 0;
      if (expMs > nowMs || cdMs > nowMs || winMs > nowMs) {
        otpsObj[key] = val;
      }
    });
    const botSessionsObj: Record<string, BotSessionRecord> = {};
    this.botSessions.forEach((val, key) => {
      if (new Date(val.expiresAt).getTime() > nowMs) {
        botSessionsObj[key] = val;
      }
    });
    const processedMsgObj: Record<string, number> = {};
    this.processedBotMessageIds.forEach((exp, key) => {
      if (exp > nowMs) {
        processedMsgObj[key] = exp;
      }
    });

    return {
      version: 1,
      users: this.users,
      canteens: this.canteens,
      transactions: this.transactions,
      topups: this.topups,
      settlements: this.settlements,
      notifications: this.notifications,
      classLeaderTopUpLogs: this.classLeaderTopUpLogs,
      classBillings: billingsObj,
      payLaterConfig: this.payLaterConfig,
      payLaterRecords: payLaterObj,
      payLaterLogs: this.payLaterLogs,
      passwordResetOtps: otpsObj,
      botSessions: botSessionsObj,
      processedBotMessageIds: processedMsgObj,
    };
  }

  importSnapshot(snap: PersistedStoreSnapshot): void {
    this.users = Array.isArray(snap.users) ? snap.users : [...initialUsers];
    this.canteens = Array.isArray(snap.canteens) ? snap.canteens : [];
    this.transactions = Array.isArray(snap.transactions) ? snap.transactions : [];
    this.topups = Array.isArray(snap.topups) ? snap.topups : [];
    this.settlements = Array.isArray(snap.settlements) ? snap.settlements : [];
    this.notifications = Array.isArray(snap.notifications) ? snap.notifications : [];
    this.classLeaderTopUpLogs = Array.isArray(snap.classLeaderTopUpLogs)
      ? snap.classLeaderTopUpLogs
      : [];

    this.classBillings = new Map();
    if (snap.classBillings && typeof snap.classBillings === "object") {
      Object.entries(snap.classBillings).forEach(([k, v]) => {
        this.classBillings.set(k, v);
      });
    }

    if (snap.payLaterConfig) {
      this.payLaterConfig = snap.payLaterConfig;
    }

    this.payLaterRecords = new Map();
    if (snap.payLaterRecords && typeof snap.payLaterRecords === "object") {
      Object.entries(snap.payLaterRecords).forEach(([k, v]) => {
        this.payLaterRecords.set(k, v);
      });
    }

    this.payLaterLogs = Array.isArray(snap.payLaterLogs) ? snap.payLaterLogs : [];
    this.passwordResetOtps = new Map();
    if (snap.passwordResetOtps && typeof snap.passwordResetOtps === "object") {
      Object.entries(snap.passwordResetOtps).forEach(([k, v]) => {
        this.passwordResetOtps.set(k, v);
      });
    }
    this.botSessions = new Map();
    if (snap.botSessions && typeof snap.botSessions === "object") {
      Object.entries(snap.botSessions).forEach(([k, v]) => {
        this.botSessions.set(k, v);
      });
    }
    this.processedBotMessageIds = new Map();
    if (snap.processedBotMessageIds && typeof snap.processedBotMessageIds === "object") {
      Object.entries(snap.processedBotMessageIds).forEach(([k, v]) => {
        this.processedBotMessageIds.set(k, v);
      });
    }
    // Always guarantee Admin Koperasi account exists
    this.syncSeedData();
  }

  async hydrate(): Promise<void> {
    if (!isNeonDatabaseConfigured()) return;
    try {
      const snap = await loadNeonState<PersistedStoreSnapshot>();
      if (snap) {
        this.importSnapshot(snap);
      } else {
        // First boot on an empty Neon DB: initialize with clean Admin-only state
        this.syncSeedData();
        await saveNeonState(this.exportSnapshot());
      }
    } catch (err) {
      console.error("[NeonStore] hydrate error:", err);
    }
  }

  async persist(): Promise<void> {
    if (!isNeonDatabaseConfigured()) return;
    try {
      await saveNeonState(this.exportSnapshot());
    } catch (err) {
      console.error("[NeonStore] persist error:", err);
      throw err;
    }
  }
}

// Global singleton pattern to prevent resets during HMR in Next.js development
declare global {
  // eslint-disable-next-line no-var
  var __kantinpayStore: DataStore | undefined;
}

const existingStore = global.__kantinpayStore;
if (existingStore) {
  // Always refresh prototype on HMR so newly added methods are immediately available
  Object.setPrototypeOf(existingStore, DataStore.prototype);
}
export const store =
  existingStore &&
  typeof existingStore.syncSeedData === "function" &&
  typeof existingStore.getClassBilling === "function"
    ? existingStore
    : new DataStore();

store.syncSeedData();

if (process.env.NODE_ENV !== "production") {
  global.__kantinpayStore = store;
}


