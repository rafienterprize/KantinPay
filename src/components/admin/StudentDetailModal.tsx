"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { User } from "@/types";
import { formatRupiah } from "@/lib/utils";
import {
  Phone,
  Mail,
  GraduationCap,
  Wallet,
  Save,
  CheckCircle2,
  AlertCircle,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Trash2,
  Crown,
  MessageCircle,
} from "lucide-react";

interface StudentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: User | null;
  allStudents?: User[];
  onTopUp?: (student: User) => void;
}

export function StudentDetailModal({
  isOpen,
  onClose,
  student,
  allStudents = [],
}: StudentDetailModalProps) {
  const [editedStudent, setEditedStudent] = useState<User | null>(null);
  const [originalStudent, setOriginalStudent] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showUnsavedWarning, setShowUnsavedWarning] = useState(false);
  const [showLeaderReplaceConfirm, setShowLeaderReplaceConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [unfreezing, setUnfreezing] = useState(false);

  const handleUnfreezeBalance = async () => {
    if (!editedStudent) return;
    setUnfreezing(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/students/${editedStudent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unfreeze" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error || "Gagal membuka bekuan saldo siswa.",
        });
        return;
      }
      setEditedStudent((prev) =>
        prev
          ? { ...prev, isBalanceFrozen: false, balanceFreezeReason: null }
          : prev
      );
      setOriginalStudent((prev) =>
        prev
          ? { ...prev, isBalanceFrozen: false, balanceFreezeReason: null }
          : prev
      );
      setMessage({
        type: "success",
        text: data.message || "Bekuan saldo siswa berhasil dibuka.",
      });
    } catch {
      setMessage({
        type: "error",
        text: "Terjadi kesalahan jaringan saat membuka bekuan saldo.",
      });
    } finally {
      setUnfreezing(false);
    }
  };

  React.useEffect(() => {
    if (student && isOpen) {
      setEditedStudent({ ...student });
      setOriginalStudent({ ...student });
      setMessage(null);
      setNewPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setShowUnsavedWarning(false);
      setShowLeaderReplaceConfirm(false);
      setShowDeleteConfirm(false);
    }
  }, [student, isOpen]);

  if (!student || !editedStudent || !originalStudent) return null;

  const existingClassLeader =
    allStudents.find(
      (s) =>
        s.id !== editedStudent.id &&
        s.className === editedStudent.className &&
        Boolean(s.isClassLeader)
    ) || null;
  const willReplaceLeader = Boolean(editedStudent.isClassLeader) && Boolean(existingClassLeader);

  // Check if there are unsaved changes
  const hasUnsavedChanges = () => {
    if (newPassword || confirmPassword) return true;
    
    return (
      editedStudent.fullName !== originalStudent.fullName ||
      editedStudent.studentId !== originalStudent.studentId ||
      editedStudent.email !== originalStudent.email ||
      editedStudent.whatsappNumber !== originalStudent.whatsappNumber ||
      editedStudent.className !== originalStudent.className ||
      Boolean(editedStudent.isClassLeader) !== Boolean(originalStudent.isClassLeader)
    );
  };

  const handleClose = () => {
    if (hasUnsavedChanges() && !saving) {
      setShowUnsavedWarning(true);
    } else {
      onClose();
    }
  };

  const handleForceClose = () => {
    setShowUnsavedWarning(false);
    if (student) {
      setEditedStudent({ ...student });
      setOriginalStudent({ ...student });
    }
    setNewPassword("");
    setConfirmPassword("");
    setMessage(null);
    onClose();
  };

  const classOptions = [
    { value: "X RPL 1", label: "X RPL 1" },
    { value: "X TKJ 1", label: "X TKJ 1" },
    { value: "XI RPL 1", label: "XI RPL 1" },
    { value: "XI SIJA 1", label: "XI SIJA 1" },
    { value: "XII SIJA 1", label: "XII SIJA 1" },
    { value: "XII SIJA 2", label: "XII SIJA 2" },
  ];

  const handleSave = async (confirmedLeaderReplace = false) => {
    setMessage(null);

    // Validasi password jika diisi
    if (newPassword || confirmPassword) {
      if (newPassword.length < 6) {
        setMessage({ type: "error", text: "Password minimal 6 karakter" });
        return;
      }
      if (newPassword !== confirmPassword) {
        setMessage({ type: "error", text: "Password dan konfirmasi tidak cocok" });
        return;
      }
    }

    // Minta konfirmasi jika akan menggantikan Ketua Kelas yang sudah ada
    if (willReplaceLeader && !confirmedLeaderReplace) {
      setShowLeaderReplaceConfirm(true);
      return;
    }

    setShowLeaderReplaceConfirm(false);
    setSaving(true);

    try {
      const updateData: any = {
        fullName: editedStudent.fullName,
        studentId: editedStudent.studentId,
        email: editedStudent.email,
        whatsappNumber: editedStudent.whatsappNumber,
        className: editedStudent.className,
        isClassLeader: Boolean(editedStudent.isClassLeader),
      };

      // Tambahkan password jika diisi
      if (newPassword) {
        updateData.password = newPassword;
      }

      const res = await fetch(`/api/admin/students/${editedStudent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Gagal menyimpan perubahan" });
        setSaving(false);
        return;
      }

      const successMsg = newPassword 
        ? "Data siswa dan password berhasil diperbarui!" 
        : "Data siswa berhasil diperbarui!";
      setMessage({ type: "success", text: successMsg });
      
      setTimeout(() => {
        onClose();
        window.location.reload(); // Refresh to get updated data
      }, 1500);
    } catch {
      setMessage({ type: "error", text: "Terjadi gangguan jaringan." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);

    try {
      const res = await fetch(`/api/admin/students/${editedStudent.id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Gagal menghapus akun siswa" });
        setShowDeleteConfirm(false);
        setDeleting(false);
        return;
      }

      setMessage({ type: "success", text: "Akun siswa berhasil dihapus!" });
      setShowDeleteConfirm(false);
      setTimeout(() => {
        onClose();
        window.location.reload();
      }, 900);
    } catch (error) {
      console.error("Delete Error:", error);
      setMessage({ type: "error", text: "Terjadi gangguan jaringan." });
      setShowDeleteConfirm(false);
      setDeleting(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Ubah Profil Siswa"
        description="Ubah informasi akun dan data siswa"
        maxWidth="3xl"
        showCloseButton={false}
      >
      <div className="space-y-4 py-1">
        {/* Student Identity Card */}
        <div className="p-4 rounded-2xl border bg-[#D6EFFF]/50 border-[#5CC0F7]/30">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#5CC0F7] text-white font-heading font-bold text-xl flex items-center justify-center shrink-0">
              {editedStudent.fullName.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Nama Lengkap"
                value={editedStudent.fullName}
                onChange={(e) => setEditedStudent({ ...editedStudent, fullName: e.target.value })}
                placeholder="Nama lengkap siswa"
              />
              <Select
                label="Kelas"
                value={editedStudent.className || "XII SIJA 1"}
                onChange={(value) => setEditedStudent({ ...editedStudent, className: value })}
                options={classOptions}
                icon={<GraduationCap className="w-4 h-4" />}
              />
            </div>
          </div>
        </div>

        {/* Account & Contact Information Grid (2x2) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs text-slate-500 font-semibold mb-1.5 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
              NIS
            </label>
            <Input
              value={editedStudent.studentId || ""}
              onChange={(e) => setEditedStudent({ ...editedStudent, studentId: e.target.value })}
              placeholder="Nomor Induk Siswa"
            />
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-center gap-1.5">
            <span className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">
              Jabatan di Kelas
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setEditedStudent({ ...editedStudent, isClassLeader: false })}
                className={`py-1.5 px-2 rounded-xl text-xs font-heading font-semibold border transition cursor-pointer ${
                  !editedStudent.isClassLeader
                    ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                Siswa Biasa
              </button>
              <button
                type="button"
                onClick={() => setEditedStudent({ ...editedStudent, isClassLeader: true })}
                className={`py-1.5 px-2 rounded-xl text-xs font-heading font-semibold border transition cursor-pointer flex items-center justify-center gap-1 ${
                  editedStudent.isClassLeader
                    ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                Ketua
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
              value={editedStudent.whatsappNumber || ""}
              onChange={(e) =>
                setEditedStudent({
                  ...editedStudent,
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
              value={editedStudent.email || ""}
              onChange={(e) => setEditedStudent({ ...editedStudent, email: e.target.value })}
              placeholder="email@example.com"
            />
          </div>
        </div>

        {/* Warning banner when promoting will replace an existing Ketua Kelas */}
        {willReplaceLeader && existingClassLeader && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-rose-800 leading-relaxed">
              <p className="font-heading font-bold text-rose-900 mb-0.5">
                Peringatan Pergantian Ketua Kelas
              </p>
              <p>
                Kelas <strong>{editedStudent.className}</strong> saat ini sudah memiliki Ketua Kelas (
                <strong>{existingClassLeader.fullName}</strong>). Jika disimpan, jabatan Ketua Kelas
                akan otomatis berpindah ke <strong>{editedStudent.fullName}</strong> dan{" "}
                <strong>{existingClassLeader.fullName}</strong> akan berubah menjadi Siswa Biasa.
              </p>
            </div>
          </div>
        )}

        {/* Password Reset Section (2 columns side-by-side) */}
        <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
          <div className="mb-2.5">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#0284c7]" />
              <h4 className="text-xs font-heading font-bold text-slate-900">Reset Password (Opsional)</h4>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Kosongkan jika tidak ingin mengubah password (min. 6 karakter).
            </p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <Input
                label="Password Baru"
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Masukkan password baru"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-9 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="relative">
              <Input
                label="Konfirmasi Password"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi password baru"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-9 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Balance Information (Red with Reason & Admin Unlock Button if Frozen) */}
        <div
          className={`px-4 py-3.5 rounded-2xl border space-y-2.5 ${
            editedStudent.isBalanceFrozen
              ? "bg-rose-50 border-rose-300"
              : "bg-[#D6EFFF]/50 border-[#5CC0F7]/40"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  editedStudent.isBalanceFrozen
                    ? "bg-rose-600 text-white"
                    : "bg-white/80 text-[#0284c7]"
                }`}
              >
                {editedStudent.isBalanceFrozen ? (
                  <Lock className="w-4 h-4" />
                ) : (
                  <Wallet className="w-4 h-4" />
                )}
              </div>
              <div>
                <span
                  className={`text-[11px] font-heading font-semibold block ${
                    editedStudent.isBalanceFrozen ? "text-rose-700" : "text-slate-600"
                  }`}
                >
                  {editedStudent.isBalanceFrozen ? "Saldo Dibekukan" : "Saldo Tersedia"}
                </span>
                <span
                  className={`font-heading font-bold text-xl ${
                    editedStudent.isBalanceFrozen ? "text-rose-700" : "text-slate-900"
                  }`}
                >
                  {formatRupiah(editedStudent.balance)}
                </span>
              </div>
            </div>

            {editedStudent.isBalanceFrozen && (
              <Button
                type="button"
                variant="danger"
                size="sm"
                loading={unfreezing}
                onClick={handleUnfreezeBalance}
                className="rounded-xl h-9 px-3.5 text-xs font-heading font-semibold shrink-0"
              >
                <Unlock className="w-3.5 h-3.5 mr-1.5" />
                <span>Buka Bekuan Saldo</span>
              </Button>
            )}
          </div>

          {editedStudent.isBalanceFrozen && editedStudent.balanceFreezeReason && (
            <div className="pt-2 border-t border-rose-200/80 flex items-start gap-2 text-xs text-rose-700 leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{editedStudent.balanceFreezeReason}</span>
            </div>
          )}
        </div>

        {/* Feedback message */}
        {message && (
          <div
            className={`p-3 rounded-2xl text-xs flex items-center gap-2 ${
              message.type === "success"
                ? "bg-[#D6EFFF]/60 text-[#0284c7] border border-[#5CC0F7]/40"
                : "bg-rose-50 text-rose-700 border border-rose-200"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* Action Buttons (Compact 2-row grid) */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="md"
              onClick={handleClose}
              disabled={saving}
              className="flex-1 rounded-xl h-10"
            >
              Tutup
            </Button>
            <Button
              variant="primary"
              size="md"
              loading={saving}
              onClick={() => handleSave(false)}
              className="flex-1 rounded-xl h-10"
            >
              <Save className="w-4 h-4 mr-2" />
              Simpan Perubahan
            </Button>
          </div>
          
          <div className={`grid grid-cols-1 ${editedStudent.whatsappNumber ? "sm:grid-cols-2" : ""} gap-2.5`}>
            {editedStudent.whatsappNumber && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const digits = editedStudent.whatsappNumber.replace(/\D/g, "");
                  const waNum = digits.startsWith("0")
                    ? `62${digits.slice(1)}`
                    : digits.startsWith("8")
                    ? `62${digits}`
                    : digits;
                  const text = encodeURIComponent(
                    `Halo ${editedStudent.fullName}${editedStudent.className ? ` (${editedStudent.className})` : ""}, kami dari Pengurus Koperasi KantinPay ingin menghubungi terkait akun KantinPay Anda.`
                  );
                  window.open(`https://wa.me/${waNum}?text=${text}`, "_blank");
                }}
                disabled={saving}
                className="w-full rounded-xl h-10 text-[#0284c7] border-[#5CC0F7]/50 bg-[#D6EFFF]/35 hover:bg-[#D6EFFF]/70"
              >
                <MessageCircle className="w-4 h-4 mr-2" />
                Hubungi via WhatsApp
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={saving}
              className="w-full rounded-xl h-10 text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-300"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Hapus Akun Siswa
            </Button>
          </div>
        </div>
      </div>
    </Modal>

    {/* Leader Replacement Confirmation Modal */}
    <Modal
      isOpen={showLeaderReplaceConfirm}
      onClose={() => setShowLeaderReplaceConfirm(false)}
      title="Konfirmasi Pergantian Ketua Kelas"
      description={`Kelas ${editedStudent.className || ""} sudah memiliki Ketua Kelas aktif`}
      maxWidth="md"
    >
      <div className="space-y-4 py-2">
        <div className="p-4 rounded-2xl bg-[#D6EFFF]/50 border border-[#5CC0F7]/40 flex gap-3">
          <Crown className="w-5 h-5 text-[#0284c7] shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 leading-relaxed space-y-1">
            <p className="font-heading font-bold text-sm text-slate-900">
              Ganti Ketua Kelas {editedStudent.className}?
            </p>
            <p>
              Jabatan Ketua Kelas akan dicabut dari{" "}
              <strong className="text-slate-900">{existingClassLeader?.fullName}</strong> (menjadi
              Siswa Biasa) dan dipindahkan ke{" "}
              <strong className="text-[#0284c7]">{editedStudent.fullName}</strong>.
            </p>
            <p className="text-slate-500">
              Akses Top-Up di Website &amp; Bot WhatsApp akan otomatis berpindah saat itu juga.
            </p>
          </div>
        </div>

        <div className="flex gap-3 pt-1">
          <Button
            variant="outline"
            size="md"
            onClick={() => setShowLeaderReplaceConfirm(false)}
            disabled={saving}
            className="flex-1 rounded-xl"
          >
            Batal
          </Button>
          <Button
            variant="primary"
            size="md"
            loading={saving}
            onClick={() => handleSave(true)}
            className="flex-1 rounded-xl"
          >
            Ya, Ganti Ketua Kelas
          </Button>
        </div>
      </div>
    </Modal>

    {/* Unsaved Changes Warning Modal */}
    <Modal
      isOpen={showUnsavedWarning}
      onClose={() => setShowUnsavedWarning(false)}
      title="Perubahan Belum Disimpan"
      description="Ada perubahan yang belum disimpan"
      maxWidth="md"
    >
      <div className="space-y-4 py-2">
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-amber-900 font-semibold mb-1">
              Anda memiliki perubahan yang belum disimpan
            </p>
            <p className="text-xs text-amber-700">
              Jika Anda menutup sekarang, semua perubahan akan hilang. Apakah Anda yakin ingin keluar tanpa menyimpan?
            </p>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            variant="outline"
            size="md"
            onClick={() => setShowUnsavedWarning(false)}
            className="flex-1 rounded-xl"
          >
            Kembali Edit
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={handleForceClose}
            className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700"
          >
            Tutup Tanpa Simpan
          </Button>
        </div>
      </div>
    </Modal>

    {/* Delete Confirmation Modal */}
    <Modal
      isOpen={showDeleteConfirm}
      onClose={() => setShowDeleteConfirm(false)}
      title="Konfirmasi Hapus Akun"
      description="Tindakan ini tidak dapat dibatalkan"
      maxWidth="md"
    >
      <div className="space-y-4 py-2">
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-rose-900 font-semibold mb-1">
              Peringatan! Tindakan Permanen
            </p>
            <p className="text-xs text-rose-700 mb-2">
              Anda akan menghapus akun siswa <strong>{editedStudent.fullName}</strong> secara permanen.
            </p>
            <ul className="text-xs text-rose-700 space-y-1 ml-4 list-disc">
              <li>Semua data siswa akan dihapus</li>
              <li>Riwayat transaksi akan hilang</li>
              <li>Saldo sebesar <strong>{formatRupiah(editedStudent.balance)}</strong> akan hangus</li>
              <li>Tindakan ini tidak dapat dibatalkan</li>
            </ul>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            variant="outline"
            size="md"
            onClick={() => setShowDeleteConfirm(false)}
            disabled={deleting}
            className="flex-1 rounded-xl"
          >
            Batal
          </Button>
          <Button
            variant="primary"
            size="md"
            loading={deleting}
            onClick={handleDelete}
            className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Ya, Hapus Akun
          </Button>
        </div>
      </div>
    </Modal>
  </>
  );
}
