"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { User } from "@/types";
import { formatRupiah } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { SkeletonCard, SkeletonTable } from "@/components/ui/Skeleton";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import {
  Briefcase,
  Wallet,
  Crown,
  Plus,
  ArrowUpCircle,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  MessageCircle,
  Phone,
  Mail,
  Lock,
  Unlock,
  Save,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

type SafeTeacher = Omit<User, "passwordHash">;

export default function AdminTeachersPage() {
  const [teachers, setTeachers] = useState<SafeTeacher[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [summary, setSummary] = useState({
    totalTeachers: 0,
    totalBalance: 0,
    totalCoordinators: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDept, setSelectedDept] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [balanceFilter, setBalanceFilter] = useState("all");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 10;

  // Add modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState("");
  const [showAddPass, setShowAddPass] = useState(false);
  const [customDept, setCustomDept] = useState("");
  const [newTeacher, setNewTeacher] = useState({
    fullName: "",
    nip: "",
    department: "Guru NA",
    email: "",
    password: "",
    whatsappNumber: "",
    isDepartmentCoordinator: false,
  });
  const [createdResult, setCreatedResult] = useState<{
    name: string;
    phone: string;
    delivered: boolean;
  } | null>(null);

  // Edit modal
  const [editTarget, setEditTarget] = useState<SafeTeacher | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    nip: "",
    department: "",
    email: "",
    whatsappNumber: "",
    isDepartmentCoordinator: false,
    password: "",
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");
  const [editSuccess, setEditSuccess] = useState("");
  const [editConfirmPassword, setEditConfirmPassword] = useState("");
  const [showEditPass, setShowEditPass] = useState(false);
  const [showEditConfirmPass, setShowEditConfirmPass] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [unfreezingTeacher, setUnfreezingTeacher] = useState(false);

  const handleUnfreezeTeacher = async () => {
    if (!editTarget) return;
    setUnfreezingTeacher(true);
    setEditError("");
    setEditSuccess("");
    try {
      const res = await fetch(`/api/admin/teachers/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unfreeze" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Gagal membuka bekuan saldo guru.");
        return;
      }
      setEditTarget((prev) =>
        prev
          ? { ...prev, isBalanceFrozen: false, balanceFreezeReason: null }
          : prev
      );
      setEditSuccess(data.message || "Bekuan saldo guru berhasil dibuka.");
      fetchTeachers(true);
    } catch {
      setEditError("Terjadi kesalahan jaringan saat membuka bekuan saldo.");
    } finally {
      setUnfreezingTeacher(false);
    }
  };

  // Top-up modal
  const [topUpTarget, setTopUpTarget] = useState<SafeTeacher | null>(null);
  const [topUpAmount, setTopUpAmount] = useState("");
  const [topUpLoading, setTopUpLoading] = useState(false);
  const [topUpError, setTopUpError] = useState("");

  const fetchTeachers = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchTerm.trim()) params.set("search", searchTerm.trim());
      if (selectedDept !== "all") params.set("department", selectedDept);

      const res = await fetch(`/api/admin/teachers?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      setTeachers(data.teachers || []);
      setDepartments(data.departments || []);
      if (data.summary) setSummary(data.summary);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedDept]);

  useEffect(() => {
    setPage(1);
    fetchTeachers(false);
  }, [fetchTeachers]);

  const filteredTeachers = teachers.filter((t) => {
    if (roleFilter === "coordinator" && !t.isDepartmentCoordinator) return false;
    if (roleFilter === "regular" && t.isDepartmentCoordinator) return false;
    if (balanceFilter === "low" && t.balance >= 50000) return false;
    if (balanceFilter === "high" && t.balance < 100000) return false;
    return true;
  });

  const paginatedTeachers = filteredTeachers.slice((page - 1) * limit, page * limit);

  useRealtimeSync(() => {
    fetchTeachers(true);
  });

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError("");
    const finalDept =
      newTeacher.department === "__custom__"
        ? customDept.trim()
        : newTeacher.department;

    if (!finalDept) {
      setAddError("Mohon pilih atau masukkan nama jurusan / kelompok guru.");
      return;
    }

    setAddLoading(true);
    try {
      const res = await fetch("/api/admin/teachers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newTeacher, department: finalDept }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error || "Gagal mendaftarkan guru.");
        return;
      }
      setAddModalOpen(false);
      setCreatedResult({
        name: data.teacher?.fullName || newTeacher.fullName,
        phone: data.whatsappBot?.targetPhone || newTeacher.whatsappNumber,
        delivered: Boolean(data.whatsappBot?.delivered),
      });
      setNewTeacher({
        fullName: "",
        nip: "",
        department: departments[0] || "Guru NA",
        email: "",
        password: "",
        whatsappNumber: "",
        isDepartmentCoordinator: false,
      });
      setCustomDept("");
      fetchTeachers();
    } catch {
      setAddError("Terjadi gangguan jaringan.");
    } finally {
      setAddLoading(false);
    }
  };

  const openEditModal = (t: SafeTeacher) => {
    setEditTarget(t);
    setEditError("");
    setEditSuccess("");
    setEditConfirmPassword("");
    setShowEditPass(false);
    setShowEditConfirmPass(false);
    setDeleteConfirm(false);
    setEditForm({
      fullName: t.fullName,
      nip: t.nip || "",
      department: t.department || "Guru NA",
      email: t.email,
      whatsappNumber: t.whatsappNumber,
      isDepartmentCoordinator: Boolean(t.isDepartmentCoordinator),
      password: "",
    });
  };

  const handleUpdateTeacher = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editTarget) return;
    setEditError("");
    setEditSuccess("");

    if (editForm.password || editConfirmPassword) {
      if (editForm.password.length < 6) {
        setEditError("Password minimal 6 karakter.");
        return;
      }
      if (editForm.password !== editConfirmPassword) {
        setEditError("Password dan konfirmasi tidak cocok.");
        return;
      }
    }

    setEditLoading(true);
    try {
      const res = await fetch(`/api/admin/teachers/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Gagal memperbarui data guru.");
        return;
      }
      setEditSuccess(
        editForm.password
          ? "Data guru dan password berhasil diperbarui!"
          : "Data guru berhasil diperbarui!"
      );
      fetchTeachers(true);
      setTimeout(() => {
        setEditTarget(null);
      }, 1000);
    } catch {
      setEditError("Terjadi gangguan jaringan.");
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteTeacher = async () => {
    if (!editTarget) return;
    setEditLoading(true);
    try {
      const res = await fetch(`/api/admin/teachers/${editTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setEditTarget(null);
        setDeleteConfirm(false);
        fetchTeachers();
      }
    } finally {
      setEditLoading(false);
    }
  };

  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topUpTarget) return;
    setTopUpError("");
    const num = Number(topUpAmount);
    if (!Number.isFinite(num) || num < 1000 || num > 10000000) {
      setTopUpError("Masukkan nominal antara Rp 1.000 hingga Rp 10.000.000.");
      return;
    }
    setTopUpLoading(true);
    try {
      const res = await fetch("/api/admin/teachers/topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teacherId: topUpTarget.id, amount: num }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTopUpError(data.error || "Gagal memproses top-up.");
        return;
      }
      setTopUpTarget(null);
      setTopUpAmount("");
      fetchTeachers();
    } catch {
      setTopUpError("Terjadi gangguan jaringan.");
    } finally {
      setTopUpLoading(false);
    }
  };

  const deptSelectOptions = [
    ...departments.map((d) => ({ value: d, label: d })),
    { value: "__custom__", label: "+ Tulis Jurusan / Kelompok Lain..." },
  ];

  return (
    <AdminLayout
      pageTitle="Data Guru"
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      onFilterClick={() => setShowFilterModal(true)}
      actionButton={{
        label: "Tambah Guru",
        onClick: () => setAddModalOpen(true),
      }}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5CC0F7] animate-pulse" />
              <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                Manajemen Guru & Staf Sekolah
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900">
              Data Guru Per Jurusan
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Kelola akun guru per jurusan/kelompok serta atur Koordinator Guru yang diberi kepercayaan untuk top-up rekan guru.
            </p>
          </div>
        </div>

        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : (
            <>
              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Total Guru Terdaftar
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Briefcase className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {summary.totalTeachers} Guru
                </h3>
              </div>

              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Total Saldo Guru
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Wallet className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {formatRupiah(summary.totalBalance)}
                </h3>
              </div>

              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Koordinator Top-Up
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Crown className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {summary.totalCoordinators} Koordinator
                </h3>
              </div>
            </>
          )}
        </div>

        {/* Teachers Table */}
        <div className="rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-6">
              <SkeletonTable rows={5} />
            </div>
          ) : filteredTeachers.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-heading font-semibold text-slate-600">
                {searchTerm.trim() ||
                selectedDept !== "all" ||
                roleFilter !== "all" ||
                balanceFilter !== "all"
                  ? "Tidak ada data guru yang cocok dengan filter atau pencarian"
                  : "Belum ada guru terdaftar"}
              </p>
              <p className="text-xs text-slate-400">
                {searchTerm.trim() ||
                selectedDept !== "all" ||
                roleFilter !== "all" ||
                balanceFilter !== "all"
                  ? "Coba sesuaikan kata kunci pencarian atau reset filter."
                  : "Klik tombol \"Tambah Guru\" untuk mendaftarkan guru per jurusan/kelompok."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70">
                    <th className="py-3.5 px-5 text-xs font-heading font-bold text-slate-600">
                      Nama Guru
                    </th>
                    <th className="py-3.5 px-4 text-xs font-heading font-bold text-slate-600">
                      Jurusan / Kelompok
                    </th>
                    <th className="py-3.5 px-4 text-xs font-heading font-bold text-slate-600">
                      Kontak WA
                    </th>
                    <th className="py-3.5 px-4 text-xs font-heading font-bold text-slate-600 text-right">
                      Saldo
                    </th>
                    <th className="py-3.5 px-5 text-xs font-heading font-bold text-slate-600 text-right">
                      Top Up
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedTeachers.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => openEditModal(t)}
                      className="hover:bg-slate-50/80 transition cursor-pointer"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-bold text-sm text-slate-900">
                            {t.fullName}
                          </span>
                          {t.isDepartmentCoordinator && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D6EFFF] text-[#0284c7] text-[10px] font-heading font-bold">
                              <Crown className="w-3 h-3" />
                              Koordinator
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {t.email} {t.nip ? `• NIP ${t.nip}` : ""}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-heading font-semibold text-slate-700">
                        {t.department || "-"}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {t.whatsappNumber}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-heading font-bold text-sm">
                        <span className={t.isBalanceFrozen ? "text-rose-600" : "text-slate-900"}>
                          {formatRupiah(t.balance)}
                        </span>
                        {t.isBalanceFrozen && (
                          <span className="block text-[10px] font-semibold text-rose-500">
                            Dibekukan
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTopUpTarget(t);
                            setTopUpAmount("");
                            setTopUpError("");
                          }}
                          className="rounded-xl px-3.5 h-8 text-xs font-heading shadow-2xs"
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5 mr-1" />
                          <span>Top Up</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {filteredTeachers.length > limit && (
            <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-heading">
              <div className="text-slate-500">
                <span>Baris ditampilkan: </span>
                <span className="font-bold text-slate-800">{paginatedTeachers.length} baris</span>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-slate-500">
                  Menampilkan:{" "}
                  <strong className="text-slate-800">
                    {paginatedTeachers.length} dari {filteredTeachers.length} Guru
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
                    disabled={page * limit >= filteredTeachers.length}
                    onClick={() => setPage((p) => p + 1)}
                    className="h-8 px-2.5 rounded-xl border-slate-200"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ADD TEACHER MODAL */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => !addLoading && setAddModalOpen(false)}
        title="Daftarkan Guru Baru"
        description="Tambahkan akun guru beserta jurusan/kelompok dan izin koordinator top-up"
        maxWidth="2xl"
      >
        <form onSubmit={handleAddTeacher} className="space-y-3.5 py-1">
          {addError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{addError}</span>
            </div>
          )}

          <Input
            label="Nama Lengkap Guru"
            required
            value={newTeacher.fullName}
            onChange={(e) => setNewTeacher({ ...newTeacher, fullName: e.target.value })}
            placeholder="Masukkan Nama Lengkap"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="NIP (Opsional)"
              inputMode="numeric"
              maxLength={18}
              value={newTeacher.nip}
              onChange={(e) =>
                setNewTeacher({
                  ...newTeacher,
                  nip: e.target.value.replace(/\D/g, "").slice(0, 18),
                })
              }
              placeholder="Masukkan NIP"
            />
            <Select
              label="Jurusan / Kelompok Guru"
              value={newTeacher.department}
              onChange={(val) => setNewTeacher({ ...newTeacher, department: val })}
              options={deptSelectOptions}
            />
          </div>

          {newTeacher.department === "__custom__" && (
            <Input
              label="Nama Jurusan / Kelompok Baru"
              required
              value={customDept}
              onChange={(e) => setCustomDept(e.target.value)}
              placeholder="Misal: Guru Desain Grafis"
            />
          )}

          <Input
            label="Nomor WhatsApp (Untuk Login & Bot WA)"
            type="tel"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            required
            value={newTeacher.whatsappNumber}
            onChange={(e) =>
              setNewTeacher({
                ...newTeacher,
                whatsappNumber: e.target.value.replace(/\D/g, "").slice(0, 15),
              })
            }
            placeholder="Masukkan Nomor WhatsApp"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Email Login"
              type="email"
              required
              value={newTeacher.email}
              onChange={(e) => setNewTeacher({ ...newTeacher, email: e.target.value })}
              placeholder="Masukkan Email"
            />
            <Input
              label="Password Awal"
              type={showAddPass ? "text" : "password"}
              required
              value={newTeacher.password}
              onChange={(e) => setNewTeacher({ ...newTeacher, password: e.target.value })}
              placeholder="Minimal 6 karakter"
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowAddPass(!showAddPass)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  {showAddPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />
          </div>

          {/* Coordinator Toggle */}
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-[#D6EFFF]/45 border border-[#5CC0F7]/35">
            <div>
              <span className="text-xs font-heading font-bold text-slate-900 block">
                Jadikan Koordinator Top-Up Jurusan
              </span>
              <span className="text-[11px] text-slate-600">
                Guru ini dipercaya untuk men-top-up saldo rekan guru di jurusannya.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={newTeacher.isDepartmentCoordinator}
              onClick={() =>
                setNewTeacher({
                  ...newTeacher,
                  isDepartmentCoordinator: !newTeacher.isDepartmentCoordinator,
                })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                newTeacher.isDepartmentCoordinator ? "bg-[#5CC0F7]" : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  newTeacher.isDepartmentCoordinator ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          <div className="pt-4 flex items-center gap-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setAddModalOpen(false)}
              className="flex-1 rounded-2xl h-11"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={addLoading}
              className="flex-1 rounded-2xl h-11"
            >
              Simpan Data Guru
            </Button>
          </div>
        </form>
      </Modal>

      {/* ACCOUNT CREATED POPUP */}
      <Modal
        isOpen={Boolean(createdResult)}
        onClose={() => setCreatedResult(null)}
        title="Akun Guru Berhasil Dibuat"
        description="Pendaftaran akun guru telah tersimpan di KantinPay"
        maxWidth="sm"
      >
        {createdResult && (
          <div className="space-y-4 py-2 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h4 className="font-heading font-bold text-base text-slate-900">
                {createdResult.name}
              </h4>
              <p className="text-xs text-slate-600">
                Akun guru berhasil didaftarkan dan sudah aktif di sistem KantinPay.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#D6EFFF]/45 border border-[#5CC0F7]/35 flex items-start gap-2.5 text-left">
              <MessageCircle className="w-4 h-4 text-[#0284c7] shrink-0 mt-0.5" />
              <p className="text-xs text-slate-700 leading-relaxed">
                {createdResult.delivered
                  ? `Bot WhatsApp KantinPay telah otomatis mengirim pesan sambutan ke +${createdResult.phone}.`
                  : `Pesan sambutan Bot WhatsApp untuk +${createdResult.phone} telah diproses.`}
              </p>
            </div>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => setCreatedResult(null)}
              className="w-full rounded-2xl"
            >
              Selesai
            </Button>
          </div>
        )}
      </Modal>

      {/* TOP UP TEACHER MODAL - Matches screenshot exactly */}
      <Modal
        isOpen={Boolean(topUpTarget)}
        onClose={() => !topUpLoading && setTopUpTarget(null)}
        title="Top Up Saldo Guru"
        description="Terima setoran tunai guru di loket koperasi sekolah"
        maxWidth="md"
        showCloseButton={true}
      >
        {topUpTarget && (
          <form onSubmit={handleTopUp} className="space-y-4">
            {/* Teacher Info Card - Single card with balance */}
            <div className="p-4 rounded-2xl bg-[#D6EFFF]/30 border border-[#5CC0F7]/20">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="font-heading font-bold text-base text-slate-900 mb-0.5">
                    {topUpTarget.fullName}
                  </h4>
                  <p className="text-xs text-slate-600">
                    {topUpTarget.nip ? `NIP: ${topUpTarget.nip}` : topUpTarget.department}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 font-medium block mb-0.5">
                    Saldo Sekarang
                  </span>
                  <span className="font-heading font-bold text-base text-slate-900">
                    {formatRupiah(topUpTarget.balance)}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Amount Buttons */}
            <div>
              <label className="text-xs text-slate-700 font-bold mb-2.5 block uppercase tracking-wide">
                Pilih Nominal Cepat
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[10000, 20000, 50000, 100000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTopUpAmount(String(preset))}
                    disabled={topUpLoading}
                    className="px-3 py-2.5 rounded-xl text-xs font-heading font-bold text-slate-700 bg-white hover:bg-[#D6EFFF] hover:text-[#0284c7] border border-slate-200 transition disabled:opacity-50 cursor-pointer"
                  >
                    {formatRupiah(preset)}
                  </button>
                ))}
              </div>
            </div>

            {/* Amount Input */}
            <div>
              <label className="text-xs text-slate-700 font-bold mb-2 block uppercase tracking-wide">
                Nominal Top Up (Rp)
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <Wallet className="w-4 h-4 text-slate-400" />
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={topUpAmount ? Number(topUpAmount).toLocaleString("id-ID") : ""}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "");
                    if (!digits) {
                      setTopUpAmount("");
                      return;
                    }
                    const capped = Math.min(Number(digits), 10000000);
                    setTopUpAmount(String(capped));
                  }}
                  placeholder="Contoh: 50.000"
                  className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-200 text-sm font-heading text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5CC0F7] focus:border-transparent transition"
                />
              </div>
            </div>

            {/* Preview Total Balance - Always shown */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600 font-medium">
                  Total Saldo Setelah Top-Up:
                </span>
                <span className="font-heading font-bold text-base text-teal-600">
                  {formatRupiah(topUpTarget.balance + (Number(topUpAmount) || 0))}
                </span>
              </div>
            </div>

            {/* Error Message */}
            {topUpError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{topUpError}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setTopUpTarget(null)}
                disabled={topUpLoading}
                className="px-6 rounded-full h-11 font-heading font-semibold"
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={topUpLoading}
                disabled={!topUpAmount || Number(topUpAmount) <= 0}
                className="flex-1 rounded-full h-11 font-heading font-semibold"
              >
                Konfirmasi & Tambah Saldo
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* EDIT / DELETE TEACHER MODAL (Matches StudentDetailModal 3xl 2-column layout 1:1) */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => !editLoading && setEditTarget(null)}
        title="Ubah Profil Guru"
        description="Ubah informasi akun, jurusan, dan akses koordinator guru"
        maxWidth="3xl"
        showCloseButton={false}
      >
        {editTarget && (
          <form onSubmit={handleUpdateTeacher} className="space-y-4 py-1">
            {/* Teacher Identity Card */}
            <div className="p-4 rounded-2xl border bg-[#D6EFFF]/50 border-[#5CC0F7]/30">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#5CC0F7] text-white font-heading font-bold text-xl flex items-center justify-center shrink-0">
                  {(editForm.fullName || editTarget.fullName).slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Nama Lengkap"
                    required
                    value={editForm.fullName}
                    onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                    placeholder="Nama lengkap guru"
                  />
                  <Select
                    label="Jurusan / Kelompok"
                    value={editForm.department}
                    onChange={(val) => setEditForm({ ...editForm, department: val })}
                    options={departments.map((d) => ({ value: d, label: d }))}
                    icon={<Briefcase className="w-4 h-4" />}
                  />
                </div>
              </div>
            </div>

            {/* NIP, Jabatan, WA & Email Grid (2x2) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs text-slate-500 font-semibold mb-1.5 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  NIP (Opsional)
                </label>
                <Input
                  value={editForm.nip}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      nip: e.target.value.replace(/\D/g, "").slice(0, 18),
                    })
                  }
                  placeholder="Nomor Induk Pegawai"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-center gap-1.5">
                <span className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">
                  Jabatan di Jurusan
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setEditForm({ ...editForm, isDepartmentCoordinator: false })
                    }
                    className={`py-1.5 px-2 rounded-xl text-xs font-heading font-semibold border transition cursor-pointer ${
                      !editForm.isDepartmentCoordinator
                        ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    Guru Biasa
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditForm({ ...editForm, isDepartmentCoordinator: true })
                    }
                    className={`py-1.5 px-2 rounded-xl text-xs font-heading font-semibold border transition cursor-pointer flex items-center justify-center gap-1 ${
                      editForm.isDepartmentCoordinator
                        ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <Crown className="w-3.5 h-3.5" />
                    Koordinator
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-600 font-semibold mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  Nomor WhatsApp
                </label>
                <Input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  value={editForm.whatsappNumber}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      whatsappNumber: e.target.value.replace(/\D/g, "").slice(0, 15),
                    })
                  }
                  placeholder="08xxxxxxxxxxx"
                />
              </div>

              <div>
                <label className="text-xs text-slate-600 font-semibold mb-1.5 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  Email
                </label>
                <Input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  placeholder="email@sekolah.sch.id"
                />
              </div>
            </div>

            {/* Password Reset Section (2 columns side-by-side) */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="mb-2.5">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#0284c7]" />
                  <h4 className="text-xs font-heading font-bold text-slate-900">
                    Reset Password (Opsional)
                  </h4>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Kosongkan jika tidak ingin mengubah password (min. 6 karakter).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative">
                  <Input
                    label="Password Baru"
                    type={showEditPass ? "text" : "password"}
                    value={editForm.password}
                    onChange={(e) =>
                      setEditForm({ ...editForm, password: e.target.value })
                    }
                    placeholder="Masukkan password baru"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPass(!showEditPass)}
                    className="absolute right-3 top-9 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showEditPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="relative">
                  <Input
                    label="Konfirmasi Password"
                    type={showEditConfirmPass ? "text" : "password"}
                    value={editConfirmPassword}
                    onChange={(e) => setEditConfirmPassword(e.target.value)}
                    placeholder="Ulangi password baru"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditConfirmPass(!showEditConfirmPass)}
                    className="absolute right-3 top-9 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showEditConfirmPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Balance Information (Red with Reason & Admin Unlock Button if Frozen) */}
            <div
              className={`px-4 py-3.5 rounded-2xl border space-y-2.5 ${
                editTarget.isBalanceFrozen
                  ? "bg-rose-50 border-rose-300"
                  : "bg-[#D6EFFF]/50 border-[#5CC0F7]/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      editTarget.isBalanceFrozen
                        ? "bg-rose-600 text-white"
                        : "bg-white/80 text-[#0284c7]"
                    }`}
                  >
                    {editTarget.isBalanceFrozen ? (
                      <Lock className="w-4 h-4" />
                    ) : (
                      <Wallet className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <span
                      className={`text-[11px] font-heading font-semibold block ${
                        editTarget.isBalanceFrozen ? "text-rose-700" : "text-slate-600"
                      }`}
                    >
                      {editTarget.isBalanceFrozen ? "Saldo Dibekukan" : "Saldo Tersedia"}
                    </span>
                    <span
                      className={`font-heading font-bold text-xl ${
                        editTarget.isBalanceFrozen ? "text-rose-700" : "text-slate-900"
                      }`}
                    >
                      {formatRupiah(editTarget.balance)}
                    </span>
                  </div>
                </div>

                {editTarget.isBalanceFrozen && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    loading={unfreezingTeacher}
                    onClick={handleUnfreezeTeacher}
                    className="rounded-xl h-9 px-3.5 text-xs font-heading font-semibold shrink-0"
                  >
                    <Unlock className="w-3.5 h-3.5 mr-1.5" />
                    <span>Buka Bekuan Saldo</span>
                  </Button>
                )}
              </div>

              {editTarget.isBalanceFrozen && editTarget.balanceFreezeReason && (
                <div className="pt-2 border-t border-rose-200/80 flex items-start gap-2 text-xs text-rose-700 leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{editTarget.balanceFreezeReason}</span>
                </div>
              )}
            </div>

            {/* Feedback Messages */}
            {editError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{editError}</span>
              </div>
            )}
            {editSuccess && (
              <div className="p-3 rounded-2xl bg-[#D6EFFF]/60 border border-[#5CC0F7]/40 text-[#0284c7] text-xs flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{editSuccess}</span>
              </div>
            )}

            {/* Action Buttons (Compact 2-row grid) */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setEditTarget(null)}
                  disabled={editLoading}
                  className="flex-1 rounded-xl h-10"
                >
                  Tutup
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={editLoading}
                  className="flex-1 rounded-xl h-10"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Simpan Perubahan
                </Button>
              </div>

              <div className={`grid grid-cols-1 ${editForm.whatsappNumber ? "sm:grid-cols-2" : ""} gap-2.5`}>
                {editForm.whatsappNumber && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const normalized = editForm.whatsappNumber
                        .replace(/\D/g, "")
                        .replace(/^0/, "62");
                      const text = encodeURIComponent(
                        `Halo Bapak/Ibu ${editForm.fullName}, ini Pengurus Koperasi Sekolah KantinPay.`
                      );
                      window.open(
                        `https://wa.me/${normalized}?text=${text}`,
                        "_blank",
                        "noopener,noreferrer"
                      );
                    }}
                    className="w-full rounded-xl h-10 text-[#0284c7] border-[#5CC0F7]/50 bg-[#D6EFFF]/40 hover:bg-[#D6EFFF]/80"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Hubungi via WhatsApp
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDeleteConfirm(true)}
                  disabled={editLoading}
                  className="w-full rounded-xl h-10 text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-300"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Hapus Akun Guru
                </Button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* DELETE TEACHER CONFIRMATION MODAL */}
      <Modal
        isOpen={deleteConfirm && Boolean(editTarget)}
        onClose={() => !editLoading && setDeleteConfirm(false)}
        title="Konfirmasi Hapus Akun Guru"
        description="Tindakan ini tidak dapat dibatalkan"
        maxWidth="md"
      >
        {editTarget && (
          <div className="space-y-4 py-2">
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-rose-900 font-semibold mb-1">
                  Peringatan! Tindakan Permanen
                </p>
                <p className="text-xs text-rose-700 mb-2">
                  Anda akan menghapus akun guru{" "}
                  <strong>{editTarget.fullName}</strong> secara permanen.
                </p>
                <ul className="text-xs text-rose-700 space-y-1 ml-4 list-disc">
                  <li>Semua data akun guru akan dihapus</li>
                  <li>
                    Saldo sebesar <strong>{formatRupiah(editTarget.balance)}</strong>{" "}
                    akan hangus
                  </li>
                  <li>Tindakan ini tidak dapat dibatalkan</li>
                </ul>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setDeleteConfirm(false)}
                disabled={editLoading}
                className="flex-1 rounded-xl"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                loading={editLoading}
                onClick={handleDeleteTeacher}
                className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Ya, Hapus Akun
              </Button>
            </div>
          </div>
        )}
      </Modal>
      {/* FILTER MODAL */}
      <Modal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        title="Filter Data Guru"
        description="Saring daftar guru berdasarkan jurusan/kelompok, jabatan, dan rentang saldo"
      >
        <div className="space-y-5 py-2">
          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Jurusan / Kelompok
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { value: "all", label: "Semua Jurusan" },
                ...departments.map((d) => ({ value: d, label: d })),
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setSelectedDept(opt.value);
                    setPage(1);
                  }}
                  className={`px-3 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                    selectedDept === opt.value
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
              Jabatan di Jurusan
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "all", label: "Semua" },
                { value: "coordinator", label: "Koordinator" },
                { value: "regular", label: "Guru Biasa" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setRoleFilter(opt.value);
                    setPage(1);
                  }}
                  className={`px-3 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                    roleFilter === opt.value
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
                setSelectedDept("all");
                setRoleFilter("all");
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
