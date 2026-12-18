"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Canteen } from "@/types";
import { formatRupiah } from "@/lib/utils";
import {
  Phone,
  Mail,
  Store,
  Utensils,
  User,
  TrendingUp,
  Receipt,
  Save,
  CheckCircle2,
  AlertCircle,
  Lock,
  Eye,
  EyeOff,
  Trash2,
} from "lucide-react";

interface TenantDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: Canteen | null;
}

export function TenantDetailModal({
  isOpen,
  onClose,
  tenant,
}: TenantDetailModalProps) {
  const [editedTenant, setEditedTenant] = useState<Canteen | null>(null);
  const [originalTenant, setOriginalTenant] = useState<Canteen | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showUnsavedWarning, setShowUnsavedWarning] = useState(false);

  React.useEffect(() => {
    if (tenant && isOpen) {
      setEditedTenant({ ...tenant });
      setOriginalTenant({ ...tenant });
      setMessage(null);
      setNewPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setShowUnsavedWarning(false);
      setShowDeleteConfirm(false);
      setDeleting(false);
    }
  }, [tenant, isOpen]);

  if (!tenant || !editedTenant || !originalTenant) return null;

  const categoryOptions = [
    { value: "Makanan Berat", label: "Makanan Berat" },
    { value: "Mie & Bakso", label: "Mie & Bakso" },
    { value: "Minuman Segar", label: "Minuman Segar" },
    { value: "Snack & Gorengan", label: "Snack & Gorengan" },
    { value: "Kue & Bakery", label: "Kue & Bakery" },
  ];

  // Check if there are unsaved changes
  const hasUnsavedChanges = () => {
    if (newPassword || confirmPassword) return true;

    return (
      editedTenant.name !== originalTenant.name ||
      editedTenant.ownerName !== originalTenant.ownerName ||
      editedTenant.whatsappNumber !== originalTenant.whatsappNumber ||
      (editedTenant.email || "") !== (originalTenant.email || "") ||
      editedTenant.category !== originalTenant.category ||
      editedTenant.description !== originalTenant.description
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
    if (tenant) {
      setEditedTenant({ ...tenant });
      setOriginalTenant({ ...tenant });
    }
    setNewPassword("");
    setConfirmPassword("");
    setMessage(null);
    onClose();
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);

    // Validate required fields
    if (!editedTenant.name || !editedTenant.ownerName || !editedTenant.whatsappNumber || !editedTenant.category) {
      setMessage({ type: "error", text: "Semua field wajib diisi" });
      setSaving(false);
      return;
    }

    // Validasi password jika diisi
    if (newPassword || confirmPassword) {
      if (newPassword.length < 6) {
        setMessage({ type: "error", text: "Password minimal 6 karakter" });
        setSaving(false);
        return;
      }
      if (newPassword !== confirmPassword) {
        setMessage({ type: "error", text: "Password dan konfirmasi tidak cocok" });
        setSaving(false);
        return;
      }
    }

    try {
      const updateData: any = {
        name: editedTenant.name,
        ownerName: editedTenant.ownerName,
        whatsappNumber: editedTenant.whatsappNumber,
        email: editedTenant.email?.trim() || "",
        category: editedTenant.category,
        description: editedTenant.description || "",
      };

      // Tambahkan password jika diisi
      if (newPassword) {
        updateData.password = newPassword;
      }

      const res = await fetch(`/api/admin/tenants/${editedTenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData),
      });

      const data = await res.json();
      
      if (!res.ok) {
        console.error("API Error:", data);
        setMessage({ type: "error", text: data.error || "Gagal menyimpan perubahan" });
        setSaving(false);
        return;
      }

      const successMsg = newPassword 
        ? "Data tenant dan password berhasil diperbarui!" 
        : "Data tenant berhasil diperbarui!";
      setMessage({ type: "success", text: successMsg });
      
      setTimeout(() => {
        onClose();
        window.location.reload();
      }, 1500);
    } catch (error) {
      console.error("Network Error:", error);
      setMessage({ type: "error", text: "Terjadi gangguan jaringan. Pastikan koneksi internet Anda stabil." });
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/tenants/${editedTenant.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Gagal menghapus kantin" });
        setShowDeleteConfirm(false);
        setDeleting(false);
        return;
      }
      setShowDeleteConfirm(false);
      onClose();
      window.location.reload();
    } catch {
      setMessage({ type: "error", text: "Terjadi gangguan jaringan saat menghapus kantin." });
      setShowDeleteConfirm(false);
      setDeleting(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Ubah Profil Kantin"
        description="Ubah informasi tenant kantin"
        maxWidth="3xl"
        showCloseButton={false}
      >
        <div className="space-y-4 py-1">
          {/* Tenant Identity Card */}
          <div className="p-4 rounded-2xl bg-[#D6EFFF]/60 border border-[#5CC0F7]/30">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#5CC0F7] text-white font-heading font-bold flex items-center justify-center shrink-0">
                <Store className="w-7 h-7" />
              </div>
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Nama Kantin"
                  value={editedTenant.name}
                  onChange={(e) => setEditedTenant({ ...editedTenant, name: e.target.value })}
                  placeholder="Nama kantin"
                />
                <Select
                  label="Kategori Menu"
                  value={editedTenant.category || "Makanan Berat"}
                  onChange={(value) => setEditedTenant({ ...editedTenant, category: value })}
                  options={categoryOptions}
                  icon={<Utensils className="w-4 h-4" />}
                />
              </div>
            </div>
          </div>

          {/* Owner, Contact, Email, Description in 2x2 Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-xs text-slate-500 font-semibold mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                Nama Pemilik
              </label>
              <Input
                value={editedTenant.ownerName || ""}
                onChange={(e) => setEditedTenant({ ...editedTenant, ownerName: e.target.value })}
                placeholder="Nama pemilik kantin"
              />
            </div>

            <div>
              <label className="text-xs text-slate-500 font-semibold mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                Nomor WhatsApp
              </label>
              <Input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                value={editedTenant.whatsappNumber || ""}
                onChange={(e) =>
                  setEditedTenant({
                    ...editedTenant,
                    whatsappNumber: e.target.value.replace(/\D/g, "").slice(0, 15),
                  })
                }
                placeholder="08xxxxxxxxxxx"
              />
            </div>

            <div>
              <label className="text-xs text-slate-500 font-semibold mb-1.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                Email Login
              </label>
              <Input
                type="email"
                value={editedTenant.email || ""}
                onChange={(e) => setEditedTenant({ ...editedTenant, email: e.target.value })}
                placeholder="kantin@gmail.com"
              />
            </div>

            <div>
              <label className="text-xs text-slate-500 font-semibold mb-1.5 flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-slate-400" />
                Deskripsi Menu
              </label>
              <Input
                value={editedTenant.description || ""}
                onChange={(e) => setEditedTenant({ ...editedTenant, description: e.target.value })}
                placeholder="Deskripsi menu dan spesialisasi"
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

          {/* Compact 3-column Summary Row: Sales, Transactions, Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-[#D6EFFF]/50 rounded-xl border border-[#5CC0F7]/30">
              <div className="flex items-center gap-1.5 mb-1">
                <TrendingUp className="w-4 h-4 text-[#0284c7]" />
                <span className="text-xs text-slate-700 font-semibold">Penjualan Hari Ini</span>
              </div>
              <span className="font-heading font-bold text-lg text-slate-900 block">
                {formatRupiah(editedTenant.dailyTotal || 0)}
              </span>
            </div>

            <div className="p-3.5 bg-[#D6EFFF]/50 rounded-xl border border-[#5CC0F7]/30">
              <div className="flex items-center gap-1.5 mb-1">
                <Receipt className="w-4 h-4 text-[#0284c7]" />
                <span className="text-xs text-slate-700 font-semibold">Jumlah Transaksi</span>
              </div>
              <span className="font-heading font-bold text-lg text-slate-900 block">
                {editedTenant.dailyCount || 0} Transaksi
              </span>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-center">
              <span className="text-xs text-slate-500 font-semibold mb-1">Status Koneksi</span>
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    editedTenant.connectionStatus === "online"
                      ? "bg-[#5CC0F7] animate-pulse"
                      : "bg-slate-400"
                  }`}
                />
                <span
                  className={`text-sm font-heading font-bold ${
                    editedTenant.connectionStatus === "online"
                      ? "text-[#0284c7]"
                      : "text-slate-500"
                  }`}
                >
                  {editedTenant.connectionStatus === "online" ? "Online" : "Offline"}
                </span>
              </div>
            </div>
          </div>

          {/* Feedback message */}
          {message && (
            <div
              className={`p-3 rounded-2xl text-sm flex items-center gap-2 ${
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

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex gap-3 mb-3">
              <Button
                variant="outline"
                size="md"
                onClick={handleClose}
                disabled={saving || deleting}
                className="flex-1 rounded-xl h-11"
              >
                Tutup
              </Button>
              <Button
                variant="primary"
                size="md"
                loading={saving}
                disabled={deleting}
                onClick={handleSave}
                className="flex-1 rounded-xl h-11 whitespace-nowrap"
              >
                <Save className="w-4 h-4 mr-2" />
                Simpan Perubahan
              </Button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={saving || deleting}
              className="w-full rounded-xl h-10 text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-300"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Hapus Kantin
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
      {/* Delete Tenant Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => !deleting && setShowDeleteConfirm(false)}
        title="Hapus Data Kantin"
        description="Tindakan ini akan menghapus kantin beserta akun login pedagangnya secara permanen"
        maxWidth="md"
      >
        <div className="space-y-4 py-2">
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-rose-900 font-semibold mb-1">
                Yakin ingin menghapus {editedTenant.name}?
              </p>
              <p className="text-xs text-rose-700 leading-relaxed">
                Data kantin milik <strong>{editedTenant.ownerName}</strong> dan akun login portal pedagangnya akan dihapus permanen dari database.
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              size="md"
              disabled={deleting}
              onClick={() => setShowDeleteConfirm(false)}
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
              <Trash2 className="w-4 h-4 mr-1.5" />
              Ya, Hapus Kantin
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
