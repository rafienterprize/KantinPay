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
import { TeddyAuthRive } from "@/components/auth/TeddyAuthRive";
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
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  // Interactive Rive Auth Teddy animation states
  const [isEmailFocused, setIsEmailFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [teddySuccessCount, setTeddySuccessCount] = useState(0);
  const [teddyFailCount, setTeddyFailCount] = useState(0);
  
  // Modal states
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [showRequestAccountModal, setShowRequestAccountModal] = useState(false);

  // 2-step self-service Forgot Password (OTP WhatsApp) states
  const [fpStep, setFpStep] = useState<"request" | "verify" | "done">("request");
  const [fpIdentifier, setFpIdentifier] = useState("");
  const [fpMaskedPhone, setFpMaskedPhone] = useState("");
  const [fpOtp, setFpOtp] = useState("");
  const [fpNewPassword, setFpNewPassword] = useState("");
  const [fpConfirmPassword, setFpConfirmPassword] = useState("");
  const [fpShowPass, setFpShowPass] = useState(false);
  const [fpLoading, setFpLoading] = useState(false);
  const [fpError, setFpError] = useState("");
  const [fpInfo, setFpInfo] = useState("");
  const [fpCooldown, setFpCooldown] = useState(0);

  useEffect(() => {
    if (fpCooldown <= 0) return;
    const timer = setInterval(() => {
      setFpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [fpCooldown]);

  const formatCooldown = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const FP_COOLDOWN_KEY = "kantinpay_fp_cooldown";

  const saveFpCooldown = (data: {
    identifier: string;
    maskedPhone: string;
    retryAfterSeconds: number;
    info: string;
  }) => {
    try {
      localStorage.setItem(
        FP_COOLDOWN_KEY,
        JSON.stringify({
          identifier: data.identifier,
          maskedPhone: data.maskedPhone,
          expiresAt: Date.now() + data.retryAfterSeconds * 1000,
          info: data.info,
        })
      );
    } catch {
      // ignore storage errors
    }
  };

  const clearFpCooldown = () => {
    try {
      localStorage.removeItem(FP_COOLDOWN_KEY);
    } catch {
      // ignore
    }
  };

  const openForgotPasswordModal = () => {
    setFpOtp("");
    setFpNewPassword("");
    setFpConfirmPassword("");
    setFpShowPass(false);
    setFpError("");

    try {
      const raw = localStorage.getItem(FP_COOLDOWN_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as {
          identifier?: string;
          maskedPhone?: string;
          expiresAt?: number;
          info?: string;
        };
        const remaining = saved.expiresAt
          ? Math.ceil((saved.expiresAt - Date.now()) / 1000)
          : 0;
        if (remaining > 0) {
          setFpIdentifier(saved.identifier || email.trim());
          setFpMaskedPhone(saved.maskedPhone || "");
          setFpCooldown(remaining);
          setFpInfo(
            saved.info ||
              `Kode OTP telah dikirimkan ke WhatsApp ${saved.maskedPhone || "terdaftar Anda"}. Mohon masukkan kode OTP yang telah dikirim.`
          );
          setFpStep("verify");
          setShowForgotPasswordModal(true);
          return;
        }
        clearFpCooldown();
      }
    } catch {
      clearFpCooldown();
    }

    setFpStep("request");
    setFpIdentifier(email.trim());
    setFpMaskedPhone("");
    setFpInfo("");
    setFpCooldown(0);
    setShowForgotPasswordModal(true);
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFpError("");
    setFpInfo("");
    if (!fpIdentifier.trim()) {
      setFpError("Mohon masukkan email atau nomor WhatsApp terdaftar.");
      return;
    }
    setFpLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: fpIdentifier.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.alreadySent) {
          const secs = typeof data.retryAfterSeconds === "number" ? data.retryAfterSeconds : 300;
          const infoMsg =
            data.error ||
            "Kode OTP telah dikirimkan ke WhatsApp Anda. Mohon masukkan kode OTP yang telah dikirim.";
          setFpMaskedPhone(data.maskedPhone || "");
          setFpCooldown(secs);
          setFpInfo(infoMsg);
          setFpError("");
          saveFpCooldown({
            identifier: fpIdentifier.trim(),
            maskedPhone: data.maskedPhone || "",
            retryAfterSeconds: secs,
            info: infoMsg,
          });
          setFpStep("verify");
          return;
        }
        setFpError(data.error || "Gagal mengirim kode OTP.");
        return;
      }
      const secs = typeof data.retryAfterSeconds === "number" ? data.retryAfterSeconds : 300;
      const infoMsg = data.message || "Kode OTP 6 digit telah dikirim ke WhatsApp Anda.";
      setFpMaskedPhone(data.maskedPhone || "");
      setFpCooldown(secs);
      setFpInfo(infoMsg);
      saveFpCooldown({
        identifier: fpIdentifier.trim(),
        maskedPhone: data.maskedPhone || "",
        retryAfterSeconds: secs,
        info: infoMsg,
      });
      setFpStep("verify");
    } catch {
      setFpError("Terjadi gangguan jaringan. Silakan coba lagi.");
    } finally {
      setFpLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setFpError("");
    const cleanOtp = fpOtp.replace(/\D/g, "");
    if (cleanOtp.length !== 6) {
      setFpError("Masukkan 6 digit kode OTP yang dikirim ke WhatsApp Anda.");
      return;
    }
    if (fpNewPassword.length < 6) {
      setFpError("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (fpNewPassword !== fpConfirmPassword) {
      setFpError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    setFpLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: fpIdentifier.trim(),
          otpCode: cleanOtp,
          newPassword: fpNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFpError(data.error || "Gagal mereset kata sandi.");
        return;
      }
      clearFpCooldown();
      setFpCooldown(0);
      setFpInfo(data.message || "Kata sandi berhasil diubah!");
      setFpStep("done");
      setEmail(fpIdentifier.trim());
    } catch {
      setFpError("Terjadi gangguan jaringan. Silakan coba lagi.");
    } finally {
      setFpLoading(false);
    }
  };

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
    // Safe anti-inspect keyboard/contextmenu deterrents (guards against synthetic autofill events where e.key is undefined)
    const preventContextMenu = (e: MouseEvent) => e.preventDefault();
    const preventInspectKeys = (e: KeyboardEvent) => {
      const key = typeof e.key === "string" ? e.key.toLowerCase() : "";
      if (
        e.key === "F12" ||
        e.keyCode === 123 ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ["i", "j", "c"].includes(key)) ||
        ((e.ctrlKey || e.metaKey) && key === "u")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("contextmenu", preventContextMenu);
    document.addEventListener("keydown", preventInspectKeys, true);

    return () => {
      document.removeEventListener("contextmenu", preventContextMenu);
      document.removeEventListener("keydown", preventInspectKeys, true);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      setTeddyFailCount((c) => c + 1);
      return;
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setErrorMessage("Silakan selesaikan verifikasi keamanan Cloudflare terlebih dahulu.");
      setTeddyFailCount((c) => c + 1);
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
        setTeddyFailCount((c) => c + 1);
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

      setIsPasswordFocused(false);
      setIsEmailFocused(false);
      setTeddySuccessCount((c) => c + 1);
      setSuccessMessage("Autentikasi berhasil! Mengalihkan ke dashboard...");
      setTimeout(() => {
        router.push(data.redirectUrl || "/admin");
        router.refresh();
      }, 1350);
    } catch {
      setErrorMessage("Terjadi gangguan jaringan. Silakan coba kembali.");
      setTurnstileResetKey((prev) => prev + 1);
      setTeddyFailCount((c) => c + 1);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative">
      {/* Mobile Brand Header (above transparent Teddy, hidden on desktop where logo sits in right column) */}
      <div className="lg:hidden text-center mb-1">
        <Link href="/" className="inline-flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl overflow-hidden shadow-sm group-hover:scale-105 transition-transform">
            <Image
              src="/logo-kantinpay.png"
              alt="KantinPay Logo"
              width={40}
              height={40}
              className="w-full h-full object-cover"
            />
          </div>
          <span className="font-heading font-bold text-2xl tracking-tight text-slate-900">
            Kantin<span className="text-[#5CC0F7]">Pay</span>
          </span>
        </Link>
      </div>

      {/* Responsive Container: Transparent Teddy over Card on Mobile, 2-Column 50/50 Card on Desktop */}
      <div className="w-full max-w-md lg:max-w-5xl lg:bg-white lg:rounded-[32px] lg:shadow-md lg:border lg:border-[#D1D1D1]/60 lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left (Desktop) / Top (Mobile): Interactive Rive Auth Teddy — No Background on Mobile */}
        <div className="lg:col-span-6 bg-transparent lg:bg-gradient-to-b lg:from-[#EBF7FF] lg:via-[#D6EFFF]/80 lg:to-[#D6EFFF] relative overflow-hidden lg:border-r lg:border-[#5CC0F7]/25 h-[220px] sm:h-[260px] lg:h-auto lg:min-h-[540px] px-4 pt-2 lg:pt-4 -mb-1 lg:mb-0 z-10">
          <TeddyAuthRive
            isChecking={isEmailFocused}
            lookValue={Math.min(email.length * 2.5, 100)}
            isHandsUp={isPasswordFocused}
            isPeeking={showPassword}
            successCount={teddySuccessCount}
            failCount={teddyFailCount}
          />
        </div>

        {/* Right (Desktop) / Bottom Card (Mobile): Brand Logo + Login Form */}
        <div className="lg:col-span-6 bg-white rounded-3xl lg:rounded-none shadow-md lg:shadow-none border border-[#D1D1D1]/60 lg:border-0 p-6 sm:p-8 lg:p-10 flex flex-col justify-center relative z-20">
          <div className="mb-6">
            <Link href="/" className="hidden lg:inline-flex items-center gap-2.5 group mb-4">
              <div className="w-10 h-10 rounded-xl overflow-hidden shadow-sm group-hover:scale-105 transition-transform">
                <Image
                  src="/logo-kantinpay.png"
                  alt="KantinPay Logo"
                  width={40}
                  height={40}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="font-heading font-bold text-2xl tracking-tight text-slate-900">
                Kantin<span className="text-[#5CC0F7]">Pay</span>
              </span>
            </Link>
            <h2 className="text-xl sm:text-2xl font-heading font-bold text-slate-900">
              Masuk ke Portal Sekolah
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Sistem Pembayaran Digital Ekosistem Kantin Sekolah
            </p>
          </div>

          {/* Feedback messages */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 rounded-2xl bg-[#D6EFFF]/60 border border-[#5CC0F7]/40 text-[#0284c7] text-xs flex items-start gap-2">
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
              label="Email atau Nomor WhatsApp"
              type="text"
              inputMode="text"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              value={email}
              onFocus={() => {
                setIsEmailFocused(true);
                setIsPasswordFocused(false);
              }}
              onBlur={() => setIsEmailFocused(false)}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError("");
              }}
              error={emailError || undefined}
              placeholder="Masukkan Email atau Nomor WA"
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
              onFocus={() => {
                setIsPasswordFocused(true);
                setIsEmailFocused(false);
              }}
              onBlur={() => setIsPasswordFocused(false)}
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
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setShowPassword((prev) => !prev);
                    setIsPasswordFocused(true);
                  }}
                  className="text-slate-400 hover:text-slate-600 transition focus:outline-none cursor-pointer"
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
                  openForgotPasswordModal();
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
              <span>Masuk</span>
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
      </div>

      <div className="mt-6 text-center text-xs text-slate-400">
        <Link href="/" className="hover:text-slate-600 underline">
          Kembali ke Halaman Utama
        </Link>
      </div>

      {/* 2-Step Self-Service Forgot Password Modal (OTP WhatsApp) */}
      <Modal
        isOpen={showForgotPasswordModal}
        onClose={() => !fpLoading && setShowForgotPasswordModal(false)}
        title="Reset Kata Sandi"
        description="Verifikasi 2 langkah menggunakan kode OTP WhatsApp terdaftar"
        maxWidth="md"
      >
        <div className="space-y-4 py-2">
          {fpError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{fpError}</span>
            </div>
          )}

          {fpStep === "request" && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-[#D6EFFF]/50 border border-[#5CC0F7]/30 text-xs text-slate-700 leading-relaxed">
                Masukkan <strong>Email</strong> atau <strong>Nomor WhatsApp</strong> akun Anda. Bot KantinPay akan mengirimkan kode OTP 6 digit ke WhatsApp terdaftar Anda.
              </div>

              <Input
                label="Email atau Nomor WhatsApp"
                type="text"
                value={fpIdentifier}
                onChange={(e) => {
                  setFpIdentifier(e.target.value);
                  if (fpError) setFpError("");
                }}
                placeholder="Masukkan Email atau Nomor WA"
                icon={<Mail className="w-4 h-4" />}
              />

              <div className="flex gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setShowForgotPasswordModal(false)}
                  disabled={fpLoading}
                  className="rounded-2xl flex-1"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={fpLoading}
                  disabled={fpLoading || fpCooldown > 0}
                  className="rounded-2xl flex-1"
                >
                  {fpCooldown > 0 ? `Tunggu (${formatCooldown(fpCooldown)})` : "Kirim Kode OTP"}
                </Button>
              </div>

              <p className="text-[11px] text-slate-500 text-center pt-1">
                Atau reset langsung lewat WhatsApp dengan mengetik{" "}
                <strong className="text-slate-700">RESET</strong> ke Bot KantinPay.
              </p>
            </form>
          )}

          {fpStep === "verify" && (
            <form onSubmit={handleConfirmReset} className="space-y-3.5">
              <div className="p-3.5 rounded-2xl bg-[#D6EFFF]/50 border border-[#5CC0F7]/40 text-slate-800 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#0284c7]" />
                <span>
                  {fpInfo || (
                    <>
                      Kode OTP 6 digit telah dikirim ke WhatsApp{" "}
                      <strong>{fpMaskedPhone || "terdaftar Anda"}</strong>. Mohon masukkan kode OTP yang telah dikirim (berlaku 5 menit).
                    </>
                  )}
                </span>
              </div>

              <Input
                label="Kode OTP (6 Digit)"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={fpOtp}
                onChange={(e) => {
                  setFpOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (fpError) setFpError("");
                }}
                placeholder="Masukkan 6 digit kode OTP"
              />

              <Input
                label="Kata Sandi Baru"
                type={fpShowPass ? "text" : "password"}
                value={fpNewPassword}
                onChange={(e) => {
                  setFpNewPassword(e.target.value);
                  if (fpError) setFpError("");
                }}
                placeholder="Minimal 6 karakter"
                icon={<Lock className="w-4 h-4" />}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setFpShowPass(!fpShowPass)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    {fpShowPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />

              <Input
                label="Konfirmasi Kata Sandi Baru"
                type={fpShowPass ? "text" : "password"}
                value={fpConfirmPassword}
                onChange={(e) => {
                  setFpConfirmPassword(e.target.value);
                  if (fpError) setFpError("");
                }}
                placeholder="Ulangi kata sandi baru"
                icon={<Lock className="w-4 h-4" />}
              />

              <div className="flex gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={fpLoading || fpCooldown > 0}
                  onClick={() => {
                    setFpStep("request");
                    setFpError("");
                  }}
                  className="rounded-2xl flex-1"
                >
                  {fpCooldown > 0 ? `Kirim Ulang (${formatCooldown(fpCooldown)})` : "Kirim Ulang OTP"}
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={fpLoading}
                  className="rounded-2xl flex-1"
                >
                  Simpan Sandi Baru
                </Button>
              </div>
            </form>
          )}

          {fpStep === "done" && (
            <div className="space-y-4 text-center py-2">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h4 className="font-heading font-bold text-base text-slate-900">
                  Kata Sandi Berhasil Diubah
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {fpInfo || "Kata sandi Anda sudah diperbarui dan catatan perubahan telah dikirim ke WhatsApp Anda."}
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => setShowForgotPasswordModal(false)}
                className="w-full rounded-2xl"
              >
                Masuk
              </Button>
            </div>
          )}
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
              href="https://wa.me/6285742040461?text=Halo%2C%20saya%20ingin%20mendaftar%20akun%20KantinPay%20baru"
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
