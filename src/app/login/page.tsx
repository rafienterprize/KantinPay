"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Mail,
  Lock,
  AlertCircle,
  CheckCircle2,
  Info,
  MessageCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { CloudflareTurnstile } from "@/components/security/CloudflareTurnstile";
import { encryptLoginCredentials } from "@/lib/security/login-crypto.client";

const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY || "";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [devToolsDetected, setDevToolsDetected] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  
  // Modal states
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [showRequestAccountModal, setShowRequestAccountModal] = useState(false);

  // Restore remembered email silently (browser & mobile keyboard handle password autofill natively
  // via autoComplete="username" + "current-password" without showing intrusive Chrome Sign-in popups)
  useEffect(() => {
    try {
      const remembered = localStorage.getItem("kantinpay_remembered_email");
      if (remembered) {
        setEmail(remembered);
      }
    } catch {
      // ignore storage errors
    }
    // Anti-inspect deterrents + docked DevTools detection (handles F12 opened before hydration/refresh)
    const preventContextMenu = (e: MouseEvent) => e.preventDefault();
    const preventInspectKeys = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        e.key === "F12" ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ["i", "j", "c"].includes(key)) ||
        ((e.ctrlKey || e.metaKey) && key === "u")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const checkDevToolsOpen = () => {
      // Ignore mobile touch devices where browser chrome differences can be larger
      if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) {
        setDevToolsDetected(false);
        return;
      }
      const widthDiff = Math.abs(window.outerWidth - window.innerWidth);
      const heightDiff = Math.abs(window.outerHeight - window.innerHeight);
      const isOpen = widthDiff > 180 || heightDiff > 220;
      setDevToolsDetected(isOpen);
    };

    checkDevToolsOpen();
    document.addEventListener("contextmenu", preventContextMenu);
    document.addEventListener("keydown", preventInspectKeys, true);
    window.addEventListener("resize", checkDevToolsOpen);
    const devToolsInterval = setInterval(checkDevToolsOpen, 800);

    return () => {
      document.removeEventListener("contextmenu", preventContextMenu);
      document.removeEventListener("keydown", preventInspectKeys, true);
      window.removeEventListener("resize", checkDevToolsOpen);
      clearInterval(devToolsInterval);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (devToolsDetected) {
      return;
    }
    setErrorMessage("");
    setSuccessMessage("");

    let hasFieldError = false;
    if (!email.trim()) {
      setEmailError("Mohon masukkan email atau username Anda.");
      hasFieldError = true;
    } else {
      setEmailError("");
    }

    if (!password.trim()) {
      setPasswordError("Mohon masukkan password Anda.");
      hasFieldError = true;
    } else {
      setPasswordError("");
    }

    if (hasFieldError) {
      return;
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setErrorMessage("Silakan selesaikan verifikasi keamanan Cloudflare terlebih dahulu.");
      return;
    }

    setLoading(true);

    try {
      // Encrypt credentials client-side with RSA-2048 + AES-256-GCM so DevTools Network tab
      // never exposes plaintext email or password
      const encryptedPayload = await encryptLoginCredentials(email, password);

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          encryptedPayload
            ? {
                encryptedPayload,
                turnstileToken: turnstileToken || undefined,
              }
            : {
                email,
                password,
                turnstileToken: turnstileToken || undefined,
              }
        ),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || "Gagal masuk ke dalam sistem.");
        setTurnstileResetKey((prev) => prev + 1);
        setLoading(false);
        return;
      }

      // Save credentials to Browser/OS Password Manager so autofill & mobile keyboard
      // account recommendations persist even if browser is closed or site cache is cleared
      if (rememberMe) {
        try {
          localStorage.setItem("kantinpay_remembered_email", email.trim());
        } catch {
          // ignore
        }

        try {
          const PasswordCredentialCtor = (
            window as unknown as {
              PasswordCredential?: new (data: {
                id: string;
                password: string;
                name?: string;
              }) => Credential;
            }
          ).PasswordCredential;

          if (
            PasswordCredentialCtor &&
            "credentials" in navigator &&
            typeof navigator.credentials.store === "function"
          ) {
            const cred = new PasswordCredentialCtor({
              id: email.trim(),
              password,
              name: data.user?.fullName || email.trim(),
            });
            await navigator.credentials.store(cred);
          }
        } catch {
          // Safari/Firefox handle saving automatically via form autoComplete="username" + "current-password"
        }
      } else {
        try {
          localStorage.removeItem("kantinpay_remembered_email");
        } catch {
          // ignore
        }
      }

      setSuccessMessage("Autentikasi berhasil! Mengalihkan ke dashboard...");
      setTimeout(() => {
        router.push(data.redirectUrl || "/admin");
        router.refresh();
      }, 600);
    } catch {
      setErrorMessage("Terjadi gangguan jaringan. Silakan coba kembali.");
      setTurnstileResetKey((prev) => prev + 1);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 relative">
      {devToolsDetected && (
        <div
          className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="devtools-guard-title"
        >
          <div className="bg-white rounded-3xl border border-[#D6EFFF] shadow-2xl max-w-md w-full p-7 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-7 h-7 text-rose-500" />
            </div>
            <h2
              id="devtools-guard-title"
              className="font-heading font-bold text-xl text-slate-900 mb-2"
            >
              Akses Login Dijeda
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              Demi keamanan akun, mohon tutup{" "}
              <span className="font-semibold text-slate-800">
                Developer Tools / Inspect Element
              </span>{" "}
              terlebih dahulu untuk melanjutkan masuk ke portal KantinPay.
            </p>
            <div className="rounded-2xl bg-[#D6EFFF]/50 border border-[#5CC0F7]/30 px-4 py-3 text-xs text-slate-700">
              Halaman login akan terbuka kembali secara otomatis setelah
              Developer Tools ditutup.
            </div>
          </div>
        </div>
      )}

      {/* Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-6">
        <Link href="/" className="inline-flex items-center gap-2.5 group mb-3">
          <div className="w-11 h-11 rounded-xl overflow-hidden shadow-sm group-hover:scale-105 transition-transform">
            <Image
              src="/logo-kantinpay.png"
              alt="KantinPay Logo"
              width={44}
              height={44}
              className="w-full h-full object-cover"
            />
          </div>
          <span className="font-heading font-bold text-2xl tracking-tight text-slate-900">
            Kantin<span className="text-[#5CC0F7]">Pay</span>
          </span>
        </Link>
        <h2 className="text-2xl font-heading font-bold text-slate-900">
          Masuk ke Portal Sekolah
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Sistem Pembayaran Digital Ekosistem Kantin Sekolah
        </p>
      </div>

      {/* Main Login Card */}
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-md border border-[#D1D1D1]/60">
        {/* Feedback messages */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Form with full HTML5 Autofill & Mobile Keyboard Account Recommendations */}
        <form
          id="kantinpay-login-form"
          method="post"
          action="/login"
          autoComplete="on"
          noValidate
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <Input
            id="username"
            name="username"
            label="Email atau Username"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError("");
            }}
            error={emailError || undefined}
            placeholder="Masukkan Email"
            icon={<Mail className="w-4 h-4" />}
          />

          <Input
            id="password"
            name="password"
            label="Kata Sandi"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordError) setPasswordError("");
            }}
            error={passwordError || undefined}
            placeholder="Masukkan Password"
            icon={<Lock className="w-4 h-4" />}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-slate-600 transition focus:outline-none"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            }
          />

          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none group">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-5 h-5 rounded-lg border-2 border-slate-300 bg-white peer-checked:bg-[#0284c7] peer-checked:border-[#0284c7] transition-all duration-200 flex items-center justify-center">
                  {rememberMe && (
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </div>
              <span className="text-slate-600 font-medium group-hover:text-slate-900 transition">Ingat Saya</span>
            </label>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setShowForgotPasswordModal(true);
              }}
              className="text-[#0284c7] hover:underline font-medium"
            >
              Lupa Kata Sandi?
            </a>
          </div>

          {TURNSTILE_SITE_KEY && (
            <CloudflareTurnstile
              siteKey={TURNSTILE_SITE_KEY}
              action="login"
              resetTrigger={turnstileResetKey}
              onVerify={setTurnstileToken}
            />
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            disabled={Boolean(TURNSTILE_SITE_KEY) && !turnstileToken}
            className="w-full mt-4"
          >
            <span>Masuk Sekarang</span>
          </Button>
        </form>

        {/* Footer Request Admin */}
        <div className="mt-6 pt-5 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-500">
            Belum memiliki akses akun resmi?{" "}
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setShowRequestAccountModal(true);
              }}
              className="font-heading font-semibold text-[#0284c7] hover:underline"
            >
              Hubungi Admin / Minta Akun
            </a>
          </p>
        </div>
      </div>

      <div className="mt-8 text-center text-xs text-slate-400">
        <Link href="/" className="hover:text-slate-600 underline">
          Kembali ke Halaman Utama
        </Link>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={showForgotPasswordModal}
        onClose={() => setShowForgotPasswordModal(false)}
        title="Lupa Kata Sandi?"
        description="Hubungi administrator untuk reset password"
        maxWidth="md"
      >
        <div className="space-y-4 py-2">
          <div className="p-4 rounded-2xl bg-[#D6EFFF]/50 border border-[#5CC0F7]/30 flex gap-3">
            <Info className="w-5 h-5 text-[#0284c7] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-slate-900 font-heading font-bold mb-1.5">
                Prosedur Reset Kata Sandi
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Silakan hubungi <strong>Pengurus Koperasi Sekolah</strong> melalui loket tata usaha untuk mereset kata sandi Anda. Bawa kartu identitas siswa/staff untuk verifikasi.
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => setShowForgotPasswordModal(false)}
              className="rounded-2xl flex-1"
            >
              Tutup
            </Button>
            <a
              href="https://wa.me/6281234567890?text=Halo%2C%20saya%20ingin%20mereset%20kata%20sandi%20akun%20KantinPay%20saya"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1"
            >
              <Button
                variant="primary"
                size="md"
                className="rounded-2xl w-full"
              >
                <MessageCircle className="w-4 h-4 mr-1.5" />
                WhatsApp
              </Button>
            </a>
          </div>
        </div>
      </Modal>

      {/* Request Account Modal */}
      <Modal
        isOpen={showRequestAccountModal}
        onClose={() => setShowRequestAccountModal(false)}
        title="Permintaan Akun Baru"
        description="Informasi pendaftaran akun"
        maxWidth="md"
      >
        <div className="space-y-4 py-2">
          <div className="p-4 rounded-2xl bg-[#D6EFFF]/50 border border-[#5CC0F7]/30 flex gap-3">
            <Info className="w-5 h-5 text-[#0284c7] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-slate-900 font-heading font-bold mb-1.5">
                Pendaftaran Akun KantinPay
              </p>
              <p className="text-xs text-slate-600 leading-relaxed mb-3">
                Pendaftaran akun siswa dan tenant kantin dikoordinasikan langsung oleh <strong>Pengurus Koperasi Sekolah</strong> melalui loket tata usaha.
              </p>
              <ul className="text-xs text-slate-600 space-y-1.5 ml-4 list-disc">
                <li>Akun Siswa: Daftarkan melalui wali kelas atau tata usaha</li>
                <li>Akun Tenant: Hubungi koordinator koperasi sekolah</li>
                <li>Bawa dokumen identitas untuk verifikasi</li>
              </ul>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => setShowRequestAccountModal(false)}
              className="rounded-2xl flex-1"
            >
              Tutup
            </Button>
            <a
              href="https://wa.me/6281234567890?text=Halo%2C%20saya%20ingin%20mendaftar%20akun%20KantinPay%20baru"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1"
            >
              <Button
                variant="primary"
                size="md"
                className="rounded-2xl w-full"
              >
                <MessageCircle className="w-4 h-4 mr-1.5" />
                WhatsApp
              </Button>
            </a>
          </div>
        </div>
      </Modal>
    </div>
  );
}
