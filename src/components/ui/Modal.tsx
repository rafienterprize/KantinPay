"use client";

import React, { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
  showCloseButton?: boolean;
  disableBackdropClick?: boolean;
  /** When true, clicking outside / X / Escape prompts a confirmation before discarding changes */
  hasUnsavedChanges?: boolean;
}

// Reference counter so nested modals (e.g. confirmation dialog over a modal) never unlock scroll prematurely
let activeModalCount = 0;

function lockBackgroundScroll() {
  activeModalCount += 1;
  if (activeModalCount === 1) {
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    // Pause Lenis smooth scrolling so wheel/touch cannot move background page
    const lenis = (window as unknown as { __lenis?: { stop?: () => void } }).__lenis;
    lenis?.stop?.();
  }
}

function unlockBackgroundScroll() {
  activeModalCount = Math.max(0, activeModalCount - 1);
  if (activeModalCount === 0) {
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
    document.body.style.paddingRight = "";
    const lenis = (window as unknown as { __lenis?: { start?: () => void } }).__lenis;
    lenis?.start?.();
  }
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = "md",
  showCloseButton = true,
  disableBackdropClick = false,
  hasUnsavedChanges = false,
}: ModalProps) {
  const [mounted, setMounted] = useState(false);
  const [showUnsavedConfirm, setShowUnsavedConfirm] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setShowUnsavedConfirm(false);
    }
  }, [isOpen]);

  const attemptClose = useCallback(() => {
    if (hasUnsavedChanges) {
      setShowUnsavedConfirm(true);
      return;
    }
    onClose();
  }, [hasUnsavedChanges, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    lockBackgroundScroll();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showUnsavedConfirm) {
          setShowUnsavedConfirm(false);
        } else {
          attemptClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      unlockBackgroundScroll();
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, attemptClose, showUnsavedConfirm]);

  if (!isOpen || !mounted) return null;

  const maxWidths = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "3xl": "max-w-3xl",
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center p-4 overscroll-none"
      data-lenis-prevent
      onWheel={(e) => {
        e.stopPropagation();
      }}
      onTouchMove={(e) => {
        e.stopPropagation();
      }}
    >
      {/* Full-viewport blurred backdrop — tap anywhere outside to close */}
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm transition-opacity"
        onClick={disableBackdropClick ? undefined : attemptClose}
      />

      {/* Focused Modal Box */}
      <div
        role="dialog"
        aria-modal="true"
        data-lenis-prevent
        className={cn(
          "relative w-full rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 z-10 animate-in fade-in zoom-in-95 duration-200 overscroll-contain no-scrollbar",
          maxWidths[maxWidth]
        )}
        style={{
          maxHeight: "90vh",
          overflowY: "auto",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
        onClick={(e) => e.stopPropagation()}
        onWheel={(e) => {
          e.stopPropagation();
        }}
      >
        <div className="flex items-start justify-between mb-4 pb-2 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-heading font-semibold text-slate-800">
              {title}
            </h3>
            {description && (
              <p className="text-xs text-slate-500 mt-0.5">{description}</p>
            )}
          </div>
          {showCloseButton && (
            <button
              type="button"
              onClick={attemptClose}
              aria-label="Tutup jendela"
              className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        <div>{children}</div>

        {/* Built-in Unsaved Changes Confirmation Overlay */}
        {showUnsavedConfirm && (
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setShowUnsavedConfirm(false)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-heading font-bold text-sm text-slate-900">
                    Perubahan Belum Disimpan
                  </h4>
                  <p className="text-xs text-slate-500">
                    Data yang sudah diisi akan hilang jika jendela ditutup.
                  </p>
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowUnsavedConfirm(false)}
                  className="flex-1 rounded-2xl h-10 text-xs"
                >
                  Lanjut Mengisi
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setShowUnsavedConfirm(false);
                    onClose();
                  }}
                  className="flex-1 rounded-2xl h-10 text-xs"
                >
                  Ya, Tutup
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
