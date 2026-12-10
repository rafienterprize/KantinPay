"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import {
  Users,
  Search,
  SlidersHorizontal,
  Plus,
  Wallet,
  ArrowUpCircle,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  Wifi,
  Phone,
  Mail,
  Crown,
  Lock,
  Eye,
  EyeOff,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { SkeletonTable } from "@/components/ui/Skeleton";
import { Select } from "@/components/ui/Select";
import { formatRupiah } from "@/lib/utils";
import { User } from "@/types";
import { StudentDetailModal } from "@/components/admin/StudentDetailModal";

export default function StudentsPage() {
  const [students, setStudents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [balanceFilter, setBalanceFilter] = useState("all");
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Pagination state matching wireframe footer
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalStudents, setTotalStudents] = useState(0);

  // Top Up Modal state (string-backed with hard max limit Rp 10.000.000 so user cannot spam 0s)
  const MAX_TOPUP_AMOUNT = 10000000;
  const [topUpModalOpen, setTopUpModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<User | null>(null);
  const [topUpAmount, setTopUpAmount] = useState<string>("");
  const [topUpLoading, setTopUpLoading] = useState(false);
  const [topUpMessage, setTopUpMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const numericTopUpAmount = Math.floor(Number(topUpAmount)) || 0;

  // Add Student Modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [showStudentPassword, setShowStudentPassword] = useState(false);
  const [newStudent, setNewStudent] = useState({
    fullName: "",
    studentId: "",
    email: "",
    password: "",
    whatsappNumber: "",
    className: "XII SIJA 1",
    isClassLeader: false,
    initialBalance: 0,
  });
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState("");
  const [waBotResult, setWaBotResult] = useState<{
    delivered: boolean;
    mode: "live" | "demo";
    targetPhone: string;
    recipientName: string;
    message: string;
    waLink: string;
    gatewayStatus?: string;
  } | null>(null);

  // Detail Modal state
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailStudent, setDetailStudent] = useState<User | null>(null);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.set("search", searchTerm);
      if (classFilter !== "all") params.set("class", classFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      params.set("page", page.toString());
      params.set("limit", limit.toString());

      const res = await fetch(`/api/admin/students?${params.toString()}`);
      const data = await res.json();

      let list: User[] = data.students || [];

      // Balance filter on client
      if (balanceFilter === "low") {
        list = list.filter((s) => s.balance < 50000);
      } else if (balanceFilter === "high") {
        list = list.filter((s) => s.balance >= 100000);
      }

      setStudents(list);
      setTotalStudents(data.pagination?.total || list.length);
    } catch {
      console.error("Failed to fetch students");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, classFilter, statusFilter, balanceFilter, page, limit]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleOpenTopUp = (student: User) => {
    setSelectedStudent(student);
    setTopUpAmount("");
    setTopUpMessage(null);
    setTopUpModalOpen(true);
  };

  const handleExecuteTopUp = async () => {
    if (!selectedStudent) return;
    if (numericTopUpAmount <= 0) {
      setTopUpMessage({ type: "error", text: "Masukkan nominal top up lebih dari Rp 0." });
      return;
    }
    if (numericTopUpAmount > MAX_TOPUP_AMOUNT) {
      setTopUpMessage({
        type: "error",
        text: `Nominal top up maksimal ${formatRupiah(MAX_TOPUP_AMOUNT)} per transaksi.`,
      });
      return;
    }
    setTopUpLoading(true);
    setTopUpMessage(null);

    try {
      const res = await fetch("/api/admin/topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selectedStudent.id,
          amount: numericTopUpAmount,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setTopUpMessage({ type: "error", text: data.error || "Gagal memproses top up" });
        setTopUpLoading(false);
        return;
      }

      setTopUpMessage({
        type: "success",
        text: `Top up ${formatRupiah(numericTopUpAmount)} untuk ${selectedStudent.fullName} berhasil!`,
      });

      // Refresh student list
      fetchStudents();

      setTimeout(() => {
        setTopUpModalOpen(false);
      }, 1200);
    } catch {
      setTopUpMessage({ type: "error", text: "Terjadi gangguan jaringan saat top up." });
    } finally {
      setTopUpLoading(false);
    }
  };

  const handleAddStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError("");

    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStudent),
      });

      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error || "Gagal menambahkan siswa.");
        setAddLoading(false);
        return;
      }

      setAddModalOpen(false);
      setShowStudentPassword(false);
      setNewStudent({
        fullName: "",
        studentId: "",
        email: "",
        password: "",
        whatsappNumber: "",
        className: "XII SIJA 1",
        isClassLeader: false,
        initialBalance: 0,
      });
      if (data.whatsappBot) {
        setWaBotResult(data.whatsappBot);
      }
      fetchStudents();
    } catch {
      setAddError("Terjadi gangguan jaringan.");
    } finally {
      setAddLoading(false);
    }
  };

  return (
    <AdminLayout
      pageTitle="Data Siswa"
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      onFilterClick={() => setShowFilterModal(true)}
      actionButton={{
        label: "Tambah Siswa",
        onClick: () => setAddModalOpen(true),
      }}
    >
      <div className="space-y-5">
        {/* Top Header Card matching wireframe: Data Siswa (left) & Status Koneksi (right) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                Manajemen Pengguna
              </span>
            </div>
            <h1 className="text-2xl font-heading font-bold text-slate-900 mt-0.5">
              Data Siswa
            </h1>
            <p className="text-xs text-slate-500">
              Kelola saldo digital, top-up tunai koperasi, dan identitas siswa sekolah.
            </p>
          </div>
        </div>

        {/* Three Filter Controls matching wireframe */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Filter 1: Kelas */}
          <Select
            value={classFilter}
            onChange={(value) => setClassFilter(value)}
            options={[
              { value: "all", label: "Semua Kelas" },
              { value: "XII", label: "Kelas XII" },
              { value: "XI", label: "Kelas XI" },
              { value: "X", label: "Kelas X" },
            ]}
            placeholder="Filter Kelas"
            className="w-full"
          />

          {/* Filter 2: Status */}
          <Select
            value={statusFilter}
            onChange={(value) => setStatusFilter(value)}
            options={[
              { value: "all", label: "Semua Status" },
              { value: "active", label: "Aktif" },
              { value: "inactive", label: "Nonaktif" },
            ]}
            placeholder="Filter Status"
            className="w-full"
          />

          {/* Filter 3: Rentang Saldo */}
          <Select
            value={balanceFilter}
            onChange={(value) => setBalanceFilter(value)}
            options={[
              { value: "all", label: "Semua Saldo" },
              { value: "low", label: "< Rp 50.000" },
              { value: "high", label: "≥ Rp 100.000" },
            ]}
            placeholder="Filter Saldo"
            className="w-full"
          />
        </div>

        {/* Student Data Table matching wireframe (10 rows, table header, data siswa row, Sisa Saldo, Top Up) */}
        <div className="rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs overflow-hidden">
          {/* Table Header matching wireframe */}
          <div className="bg-[#D6EFFF]/40 border-b border-slate-200/80 px-6 py-3.5 grid grid-cols-12 text-xs font-heading font-bold text-slate-700 uppercase tracking-wider">
            <div className="col-span-6 sm:col-span-6">Data Siswa (Identitas &amp; Kelas)</div>
            <div className="col-span-3 sm:col-span-3 text-right sm:text-left">Sisa Saldo</div>
            <div className="col-span-3 sm:col-span-3 text-right">Top Up</div>
          </div>

          {/* Rows */}
          {loading ? (
            <div className="p-6">
              <SkeletonTable rows={10} />
            </div>
          ) : students.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs font-heading">
              Tidak ada data siswa yang cocok dengan filter atau pencarian.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {students.map((student) => (
                <div
                  key={student.id}
                  onClick={() => {
                    setDetailStudent(student);
                    setDetailModalOpen(true);
                  }}
                  className="px-6 py-3.5 grid grid-cols-12 items-center hover:bg-slate-50/80 transition duration-150 cursor-pointer"
                >
                  {/* Student Info */}
                  <div className="col-span-6 sm:col-span-6 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#D6EFFF] text-[#0284c7] font-heading font-bold text-xs flex items-center justify-center shrink-0">
                      {student.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-heading font-bold text-sm text-slate-900 leading-snug">
                          {student.fullName}
                        </h4>
                        <span className="text-[10px] font-heading px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                          {student.className || "XII SIJA"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 font-medium">
                        NIS: {student.studentId || "-"} • WA: {student.whatsappNumber}
                      </p>
                    </div>
                  </div>

                  {/* Sisa Saldo */}
                  <div className="col-span-3 sm:col-span-3 text-right sm:text-left">
                    <span className="font-heading font-bold text-sm text-slate-900 block">
                      {formatRupiah(student.balance)}
                    </span>
                  </div>

                  {/* Top Up Action Button */}
                  <div className="col-span-3 sm:col-span-3 flex justify-end">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenTopUp(student);
                      }}
                      className="rounded-2xl px-3.5 py-1.5 h-8 text-xs font-heading shadow-2xs"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5 mr-1" />
                      <span>Top Up</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Table Footer / Pagination matching wireframe */}
          <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-heading">
            {/* Left: row per page count */}
            <div className="text-slate-500">
              <span>Baris per halaman: </span>
              <span className="font-bold text-slate-800">10 baris</span>
            </div>

            {/* Right: table count & table nav buttons */}
            <div className="flex items-center gap-4">
              <span className="text-slate-500">
                Menampilkan:{" "}
                <strong className="text-slate-800">
                  {students.length} dari {totalStudents} Siswa
                </strong>
              </span>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-2.5 rounded-xl border-slate-200"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="px-2 font-bold text-slate-700">Hal {page}</span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={students.length < limit}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-8 px-2.5 rounded-xl border-slate-200"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* TOP UP MODAL */}
      <Modal
        isOpen={topUpModalOpen}
        onClose={() => setTopUpModalOpen(false)}
        title="Top Up Saldo Siswa"
        description="Terima setoran tunai siswa di loket koperasi sekolah"
      >
        {selectedStudent && (
          <div className="space-y-4 py-1">
            {/* Student Card Summary */}
            <div className="p-4 rounded-2xl bg-[#D6EFFF] border border-[#5CC0F7]/40 flex items-center justify-between">
              <div>
                <h4 className="font-heading font-bold text-slate-900 text-sm">
                  {selectedStudent.fullName}
                </h4>
                <p className="text-xs text-slate-500">
                  NIS: {selectedStudent.studentId} • Kelas: {selectedStudent.className}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block font-medium">Saldo Sekarang</span>
                <span className="font-heading font-bold text-slate-900 text-base">
                  {formatRupiah(selectedStudent.balance)}
                </span>
              </div>
            </div>

            {/* Quick Amount Buttons */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Pilih Nominal Cepat
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[10000, 20000, 50000, 100000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTopUpAmount(String(amt))}
                    className={`py-2 px-1 rounded-xl text-xs font-heading font-bold border transition cursor-pointer ${
                      numericTopUpAmount === amt
                        ? "bg-[#5CC0F7] text-white border-[#5CC0F7] shadow-xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {formatRupiah(amt).replace(",00", "")}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Input (Hard-clamped to Rp 10.000.000, no stuck 0) */}
            <Input
              label="Nominal Top Up (Rp)"
              type="number"
              min={1000}
              max={MAX_TOPUP_AMOUNT}
              step={1000}
              value={topUpAmount}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
                if (digits === "") {
                  setTopUpAmount("");
                  return;
                }
                if (Number(digits) > MAX_TOPUP_AMOUNT) return;
                setTopUpAmount(digits);
              }}
              placeholder="Masukkan Nominal"
              icon={<Wallet className="w-4 h-4" />}
            />

            {/* Summary preview */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs flex justify-between items-center font-heading">
              <span className="text-slate-500">Total Saldo Setelah Top Up:</span>
              <span className="font-bold text-emerald-600 text-sm">
                {formatRupiah(selectedStudent.balance + numericTopUpAmount)}
              </span>
            </div>

            {/* Feedback message */}
            {topUpMessage && (
              <div
                className={`p-3 rounded-2xl text-xs flex items-center gap-2 ${
                  topUpMessage.type === "success"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-rose-50 text-rose-700 border border-rose-200"
                }`}
              >
                {topUpMessage.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{topUpMessage.text}</span>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTopUpModalOpen(false)}
                className="rounded-2xl"
              >
                Batal
              </Button>
              <Button
                variant="primary"
                size="md"
                loading={topUpLoading}
                onClick={handleExecuteTopUp}
                className="rounded-2xl px-6"
              >
                Konfirmasi & Tambah Saldo
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ADD STUDENT MODAL */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => {
          setAddModalOpen(false);
          setAddError("");
          setShowStudentPassword(false);
          setNewStudent({
            fullName: "",
            studentId: "",
            email: "",
            password: "",
            whatsappNumber: "",
            className: "XII SIJA 1",
            isClassLeader: false,
            initialBalance: 0,
          });
        }}
        title="Tambah Data Siswa Baru"
        description="Daftarkan akun siswa baru ke dalam ekosistem KantinPay"
        hasUnsavedChanges={Boolean(
          newStudent.fullName.trim() ||
            newStudent.studentId.trim() ||
            newStudent.email.trim() ||
            newStudent.password.trim() ||
            newStudent.whatsappNumber.trim() ||
            newStudent.initialBalance > 0
        )}
      >
        <form onSubmit={handleAddStudentSubmit} className="space-y-3.5 py-1">
          {addError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{addError}</span>
            </div>
          )}

          <Input
            label="Nama Lengkap Siswa"
            required
            value={newStudent.fullName}
            onChange={(e) => setNewStudent({ ...newStudent, fullName: e.target.value })}
            placeholder="Masukkan Nama Lengkap"
            icon={<GraduationCap className="w-4 h-4" />}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Nomor Induk Siswa (NIS)"
              required
              inputMode="numeric"
              maxLength={12}
              value={newStudent.studentId}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 12);
                setNewStudent({ ...newStudent, studentId: digits });
              }}
              placeholder="Masukkan NIS"
            />

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Kelas
              </label>
              <Select
                value={newStudent.className}
                onChange={(value) => setNewStudent({ ...newStudent, className: value })}
                options={[
                  { value: "X RPL 1", label: "X RPL 1" },
                  { value: "X TKJ 1", label: "X TKJ 1" },
                  { value: "XI RPL 1", label: "XI RPL 1" },
                  { value: "XI SIJA 1", label: "XI SIJA 1" },
                  { value: "XII SIJA 1", label: "XII SIJA 1" },
                  { value: "XII SIJA 2", label: "XII SIJA 2" },
                ]}
                icon={<GraduationCap className="w-4 h-4" />}
              />
            </div>
          </div>

          <Input
            label="Email Siswa"
            type="email"
            required
            autoComplete="off"
            value={newStudent.email}
            onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
            placeholder="Masukkan Email Siswa"
            icon={<Mail className="w-4 h-4" />}
          />

          <Input
            label="Kata Sandi Akun"
            type={showStudentPassword ? "text" : "password"}
            required
            minLength={6}
            autoComplete="new-password"
            value={newStudent.password}
            onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })}
            placeholder="Masukkan Kata Sandi (min. 6 karakter)"
            icon={<Lock className="w-4 h-4" />}
            rightElement={
              <button
                type="button"
                onClick={() => setShowStudentPassword((prev) => !prev)}
                className="text-slate-400 hover:text-slate-600 transition cursor-pointer flex items-center justify-center"
                aria-label={showStudentPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              >
                {showStudentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
          />

          <div>
            <Input
              label="Nomor WhatsApp (Untuk Bot WA)"
              required
              inputMode="tel"
              autoComplete="off"
              value={newStudent.whatsappNumber}
              onChange={(e) =>
                setNewStudent({
                  ...newStudent,
                  whatsappNumber: e.target.value.replace(/\D/g, "").slice(0, 15),
                })
              }
              placeholder="Masukkan Nomor WhatsApp"
              icon={<Phone className="w-4 h-4" />}
            />
            <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
              Bot WhatsApp KantinPay akan otomatis mengirim pesan sambutan ke nomor ini agar siswa menyimpan nomor bot.
            </p>
          </div>

          <Input
            label="Saldo Awal Setoran (Opsional)"
            type="text"
            inputMode="numeric"
            value={newStudent.initialBalance > 0 ? String(newStudent.initialBalance) : ""}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
              if (digits === "") {
                setNewStudent({ ...newStudent, initialBalance: 0 });
                return;
              }
              const parsed = Number(digits);
              if (parsed > MAX_TOPUP_AMOUNT) return;
              setNewStudent({ ...newStudent, initialBalance: parsed });
            }}
            placeholder="Masukkan Nominal"
            icon={<Wallet className="w-4 h-4" />}
          />

          {/* Role in Class: Siswa Biasa vs Ketua Kelas */}
          <div className="space-y-2 pt-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Jabatan di Kelas
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setNewStudent({ ...newStudent, isClassLeader: false })}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                  !newStudent.isClassLeader
                    ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>Siswa Biasa</span>
              </button>
              <button
                type="button"
                onClick={() => setNewStudent({ ...newStudent, isClassLeader: true })}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                  newStudent.isClassLeader
                    ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Crown className="w-4 h-4" />
                <span>Ketua Kelas</span>
              </button>
            </div>
            {newStudent.isClassLeader && (
              <p className="text-[11px] text-[#0284c7] bg-[#D6EFFF]/50 border border-[#5CC0F7]/30 rounded-xl px-3 py-2 leading-relaxed">
                Akun ini akan memiliki akses <strong>Ketua Kelas {newStudent.className}</strong> (bisa top-up teman sekelas &amp; diri sendiri dengan tenggat setor 1x24 jam ke Koperasi).
              </p>
            )}
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAddModalOpen(false)}
              className="rounded-2xl"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={addLoading}
              className="rounded-2xl px-6"
            >
              Simpan Data Siswa
            </Button>
          </div>
        </form>
      </Modal>

      {/* STUDENT DETAIL MODAL */}
      <StudentDetailModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        student={detailStudent}
      />

      {/* WHATSAPP BOT ONBOARDING CONFIRMATION MODAL */}
      <Modal
        isOpen={Boolean(waBotResult)}
        onClose={() => setWaBotResult(null)}
        title="Pesan Bot WhatsApp Diproses"
        description="Bot KantinPay otomatis menghubungi siswa untuk menyimpan nomor bot"
      >
        {waBotResult && (
          <div className="space-y-4 py-2">
            <div className="p-3.5 rounded-2xl bg-[#D6EFFF]/50 border border-[#5CC0F7]/40 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#5CC0F7] text-white flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-heading font-bold text-slate-900">
                  {waBotResult.mode === "live" && waBotResult.delivered
                    ? "Pesan Otomatis Terkirim ke WhatsApp"
                    : "Pesan Bot WA Siap (Mode Demo Lokal)"}
                </p>
                <p className="text-[11px] text-slate-600 truncate">
                  Tujuan: +{waBotResult.targetPhone} ({waBotResult.recipientName})
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-heading font-bold text-slate-500 uppercase tracking-wider block">
                Isi Pesan Otomatis dari Bot
              </span>
              <pre className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed max-h-56 overflow-y-auto">
                {waBotResult.message}
              </pre>
            </div>

            <div className="flex gap-2.5 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.open(waBotResult.waLink, "_blank")}
                className="flex-1 rounded-2xl h-10 text-xs"
              >
                Buka di WhatsApp
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setWaBotResult(null)}
                className="flex-1 rounded-2xl h-10 text-xs"
              >
                Selesai
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* FILTER MODAL */}
      <Modal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        title="Filter Data Siswa"
        description="Saring daftar siswa berdasarkan tingkat kelas, status akun, dan rentang saldo"
      >
        <div className="space-y-5 py-2">
          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Tingkat Kelas
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { value: "all", label: "Semua" },
                { value: "X", label: "Kelas X" },
                { value: "XI", label: "Kelas XI" },
                { value: "XII", label: "Kelas XII" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setClassFilter(opt.value);
                    setPage(1);
                  }}
                  className={`px-3 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                    classFilter === opt.value
                      ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Status Akun
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "all", label: "Semua Status" },
                { value: "active", label: "Aktif" },
                { value: "inactive", label: "Nonaktif" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(opt.value);
                    setPage(1);
                  }}
                  className={`px-3 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                    statusFilter === opt.value
                      ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Rentang Saldo
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "all", label: "Semua Saldo" },
                { value: "low", label: "< Rp 50.000" },
                { value: "high", label: "≥ Rp 100.000" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setBalanceFilter(opt.value);
                    setPage(1);
                  }}
                  className={`px-3 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                    balanceFilter === opt.value
                      ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2.5 pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setClassFilter("all");
                setStatusFilter("all");
                setBalanceFilter("all");
                setPage(1);
              }}
              className="flex-1 rounded-2xl h-10 text-xs"
            >
              Reset Filter
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowFilterModal(false)}
              className="flex-1 rounded-2xl h-10 text-xs"
            >
              Terapkan
            </Button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
}
