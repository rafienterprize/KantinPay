"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Utensils,
  UserCircle,
  Sparkles,
  Store,
  HelpCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useLenisScroll } from "@/components/providers/SmoothScrollProvider";
import { useCanteenCount } from "@/hooks/useCanteenCount";
import { CurvedMobileNav, CurvedNavItem } from "@/components/navigation/CurvedMobileNav";

export function FloatingNavbar() {
  const { scrollTo } = useLenisScroll();
  const canteenCount = useCanteenCount();
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");

  const canteenLabel = canteenCount > 0 ? `${canteenCount} Kantin` : "Kantin";
  const navLinks = [
    { label: "Fitur", id: "fitur", href: "#fitur", icon: Sparkles },
    { label: canteenLabel, id: "kantin", href: "#kantin", icon: Store },
    { label: "Catatan", id: "catatan", href: "#catatan", icon: Utensils },
    { label: "FAQ", id: "faq", href: "#faq", icon: HelpCircle },
  ];

  // Scroll spy to highlight active menu
  useEffect(() => {
    let frame = 0;

    const handleScroll = () => {
      if (frame) return;

      frame = window.requestAnimationFrame(() => {
        frame = 0;
        setScrolled(window.scrollY > 20);

        const sections = ["fitur", "kantin", "catatan", "faq"]
          .map((id) => ({ id, el: document.getElementById(id) }))
          .filter((section): section is { id: string; el: HTMLElement } => Boolean(section.el));

        const activationLine = Math.min(140, window.innerHeight * 0.25);
        let nextActiveSection = "";

        for (const section of sections) {
          if (section.el.getBoundingClientRect().top <= activationLine) {
            nextActiveSection = section.id;
          } else {
            break;
          }
        }

        setActiveSection(nextActiveSection);
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const handleSmoothScroll = (
    e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    targetId: string
  ) => {
    e.preventDefault();
    e.stopPropagation();

    setActiveSection(targetId === "top" ? "" : targetId);

    if (targetId === "top") {
      if (scrollTo) {
        scrollTo(0, { offset: 0, duration: 1.2 });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      window.history.replaceState(null, "", window.location.pathname);
      return;
    }

    const targetElement = document.getElementById(targetId);
    if (targetElement) {
      if (scrollTo) {
        scrollTo(targetElement, {
          offset: -80,
          duration: 1.25,
        });
      } else {
        targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
      }

      window.history.pushState(null, "", `#${targetId}`);
    } else {
      console.warn(`Target #${targetId} not found`);
    }
  };

  return (
    <>
      {/* =========================================================================
          1. DESKTOP FLOATING NAVBAR (With Smooth Motion & Gliding Active Pill)
         ========================================================================= */}
      <header className="hidden md:flex fixed top-5 inset-x-0 z-50 justify-center px-4 pointer-events-none">
        <motion.nav
          initial={{ y: -25, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className={cn(
            "pointer-events-auto flex items-center justify-between w-full max-w-5xl px-4 sm:px-6 py-2.5 rounded-full",
            "bg-white/85 backdrop-blur-md border border-[#D1D1D1]/60 shadow-sm transition-[box-shadow,background-color,border-color] duration-300",
            scrolled && "shadow-md bg-white/95 border-slate-300/80"
          )}
        >
          {/* Brand Logo with micro-interaction */}
          <Link
            href="/"
            onClick={(e) => {
              if (window.location.pathname === "/") {
                handleSmoothScroll(e, "top");
              }
            }}
            className="flex items-center gap-2.5 group cursor-pointer"
          >
            <motion.div
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.95 }}
              className="w-9 h-9 rounded-xl overflow-hidden shadow-xs transition-transform"
            >
              <Image
                src="/logo-kantinpay.png"
                alt="KantinPay Logo"
                width={36}
                height={36}
                className="w-full h-full object-cover"
              />
            </motion.div>
            <span className="font-heading font-bold text-lg tracking-tight text-slate-800">
              Kantin<span className="text-[#5CC0F7]">Pay</span>
            </span>
          </Link>

          {/* Center Navigation Links with Gliding Animated Pill */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {navLinks.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <motion.a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => handleSmoothScroll(e, link.id)}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className={cn(
                    "relative px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors duration-200 cursor-pointer select-none",
                    isActive
                      ? "text-[#0284c7] font-bold"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeNavPill"
                      className="absolute inset-0 bg-[#D6EFFF] rounded-full -z-10 shadow-2xs border border-[#5CC0F7]/30"
                      transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </motion.a>
              );
            })}
          </div>

          {/* Actions (Login only) with Tap feedback */}
          <div className="flex items-center gap-2">
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-heading font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                <UserCircle className="w-4 h-4 text-slate-400" />
                Masuk Akun
              </Link>
            </motion.div>
          </div>
        </motion.nav>
      </header>

      {/* =========================================================================
          2. MOBILE TOP BAR
         ========================================================================= */}
      <div className="md:hidden fixed top-0 inset-x-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/60 px-4 py-2.5 flex items-center justify-center shadow-2xs">
        <Link
          href="/"
          onClick={(e) => {
            if (window.location.pathname === "/") {
              handleSmoothScroll(e, "top");
            }
          }}
          className="flex items-center gap-2"
        >
          <div className="w-8 h-8 rounded-xl overflow-hidden shadow-2xs">
            <Image
              src="/logo-kantinpay.png"
              alt="KantinPay Logo"
              width={32}
              height={32}
              className="w-full h-full object-cover"
            />
          </div>
          <span className="font-heading font-bold text-base tracking-tight text-slate-900">
            Kantin<span className="text-[#5CC0F7]">Pay</span>
          </span>
        </Link>
      </div>

      {/* =========================================================================
          3. MOBILE FLOATING CURVED-NOTCH BOTTOM NAVIGATION
         ========================================================================= */}
      <CurvedMobileNav
        activeId={activeSection}
        items={[
          {
            id: "",
            label: "Beranda",
            icon: Utensils,
            onClick: (e) => handleSmoothScroll(e, "top"),
          },
          {
            id: "fitur",
            label: "Fitur",
            icon: Sparkles,
            onClick: (e) => handleSmoothScroll(e, "fitur"),
          },
          {
            id: "kantin",
            label: canteenLabel,
            icon: Store,
            onClick: (e) => handleSmoothScroll(e, "kantin"),
          },
          {
            id: "catatan",
            label: "Catatan",
            icon: Utensils,
            onClick: (e) => handleSmoothScroll(e, "catatan"),
          },
          {
            id: "faq",
            label: "FAQ",
            icon: HelpCircle,
            onClick: (e) => handleSmoothScroll(e, "faq"),
          },
          {
            id: "portal",
            label: "Portal",
            icon: UserCircle,
            href: "/login",
          },
        ] as CurvedNavItem[]}
      />
    </>
  );
}
