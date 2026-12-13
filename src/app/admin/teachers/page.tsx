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
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  MessageCircle,
  Phone,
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
  const [deleteConfirm, setDeleteConfirm] = useState(false);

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

  const paginatedTeachers = teachers.slice((page - 1) * limit, page * limit);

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

  const handleUpdateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setEditError("");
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
      setEditTarget(null);
      fetchTeachers();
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

        {/* Department Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDept("all")}
            className={`px-3.5 py-2 rounded-2xl text-xs font-heading font-semibold transition cursor-pointer ${
              selectedDept === "all"
                ? "bg-[#5CC0F7] text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            Semua Jurusan
          </button>
          {departments.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setSelectedDept(dept)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-heading font-semibold transition cursor-pointer ${
                selectedDept === dept
                  ? "bg-[#5CC0F7] text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {dept}
            </button>
          ))}
        </div>

        {/* Teachers Table */}
        <div className="rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-6">
              <SkeletonTable rows={5} />
            </div>
          ) : teachers.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-heading font-semibold text-slate-600">
                Belum ada guru terdaftar
              </p>
              <p className="text-xs text-slate-400">
                Klik tombol &quot;Tambah Guru&quot; untuk mendaftarkan guru per jurusan/kelompok.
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
                      Aksi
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
                      <td className="py-3.5 px-4 text-right font-heading font-bold text-sm text-slate-900">
                        {formatRupiah(t.balance)}
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setTopUpTarget(t);
                              setTopUpAmount("");
                              setTopUpError("");
                            }}
                            className="rounded-xl text-xs h-8 px-3"
                          >
                            Top Up
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(t);
                            }}
                            className="rounded-xl text-xs h-8 px-2.5"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {teachers.length > limit && (
            <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-heading">
              <div className="text-slate-500">
                <span>Baris ditampilkan: </span>
                <span className="font-bold text-slate-800">{paginatedTeachers.length} baris</span>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-slate-500">
                  Menampilkan:{" "}
                  <strong className="text-slate-800">
                    {paginatedTeachers.length} dari {teachers.length} Guru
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
                    disabled={page * limit >= teachers.length}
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
            required
            inputMode="tel"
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

      {/* TOP UP TEACHER MODAL */}
      <Modal
        isOpen={Boolean(topUpTarget)}
        onClose={() => !topUpLoading && setTopUpTarget(null)}
        title="Top Up Saldo Guru"
        description={topUpTarget ? `${topUpTarget.fullName} • ${topUpTarget.department}` : ""}
        maxWidth="sm"
      >
        {topUpTarget && (
          <form onSubmit={handleTopUp} className="space-y-4 py-2">
            {topUpError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{topUpError}</span>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex justify-between items-center text-xs">
              <span className="text-slate-500">Saldo Saat Ini</span>
              <span className="font-heading font-bold text-slate-900">
                {formatRupiah(topUpTarget.balance)}
              </span>
            </div>

            <Input
              label="Nominal Top Up"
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
              placeholder="Masukan Nominal"
            />

            <div className="grid grid-cols-3 gap-2">
              {[20000, 50000, 100000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTopUpAmount(String(preset))}
                  className="py-2 rounded-xl text-xs font-heading font-semibold bg-slate-50 hover:bg-[#D6EFFF] hover:text-[#0284c7] border border-slate-200 transition cursor-pointer"
                >
                  {formatRupiah(preset)}
                </button>
              ))}
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setTopUpTarget(null)}
                className="flex-1 rounded-2xl h-11"
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={topUpLoading}
                className="flex-1 rounded-2xl h-11"
              >
                Konfirmasi Top Up
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* EDIT / DELETE TEACHER MODAL */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => !editLoading && setEditTarget(null)}
        title="Ubah Profil Guru"
        description="Perbarui data guru, jurusan, atau hak akses koordinator top-up"
      >
        {editTarget && (
          <form onSubmit={handleUpdateTeacher} className="space-y-3.5 py-1">
            {editError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <Input
              label="Nama Lengkap"
              required
              value={editForm.fullName}
              onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="NIP"
                value={editForm.nip}
                onChange={(e) =>
                  setEditForm({ ...editForm, nip: e.target.value.replace(/\D/g, "").slice(0, 18) })
                }
              />
              <Select
                label="Jurusan / Kelompok"
                value={editForm.department}
                onChange={(val) => setEditForm({ ...editForm, department: val })}
                options={departments.map((d) => ({ value: d, label: d }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Email"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              />
              <Input
                label="Nomor WhatsApp"
                value={editForm.whatsappNumber}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    whatsappNumber: e.target.value.replace(/\D/g, "").slice(0, 15),
                  })
                }
              />
            </div>

            <Input
              label="Reset Password (Opsional)"
              type="password"
              value={editForm.password}
              onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
              placeholder="Kosongkan jika tidak ingin mengubah"
            />

            <div className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-[#D6EFFF]/45 border border-[#5CC0F7]/35">
              <div>
                <span className="text-xs font-heading font-bold text-slate-900 block">
                  Koordinator Top-Up Jurusan
                </span>
                <span className="text-[11px] text-slate-600">
                  Bisa men-top-up saldo rekan guru dalam jurusan yang sama.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={editForm.isDepartmentCoordinator}
                onClick={() =>
                  setEditForm({
                    ...editForm,
                    isDepartmentCoordinator: !editForm.isDepartmentCoordinator,
                  })
                }
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  editForm.isDepartmentCoordinator ? "bg-[#5CC0F7]" : "bg-slate-300"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                    editForm.isDepartmentCoordinator ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            {deleteConfirm ? (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 space-y-2.5">
                <p className="text-xs text-rose-800 font-semibold">
                  Yakin ingin menghapus akun guru {editTarget.fullName} secara permanen?
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteConfirm(false)}
                    className="flex-1 rounded-xl"
                  >
                    Batal
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    loading={editLoading}
                    onClick={handleDeleteTeacher}
                    className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700"
                  >
                    Ya, Hapus Guru
                  </Button>
                </div>
              </div>
            ) : (
              <div className="pt-3 flex items-center gap-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setDeleteConfirm(true)}
                  className="rounded-2xl h-11 border-rose-200 text-rose-600 hover:bg-rose-50 px-4"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setEditTarget(null)}
                  className="flex-1 rounded-2xl h-11"
                >
                  Tutup
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={editLoading}
                  className="flex-1 rounded-2xl h-11"
                >
                  Simpan Perubahan
                </Button>
              </div>
            )}
          </form>
        )}
      </Modal>
    </AdminLayout>
  );
}
