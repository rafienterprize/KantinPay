"use client";

import React, { useState, useEffect, useRef } from "react";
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
  const [navbarHeights, setNavbarHeights] = useState({ desktop: 60, mobile: 74 });
  const [isScrollingProgrammatically, setIsScrollingProgrammatically] = useState(false);
  const scrollLockTimerRef = useRef<NodeJS.Timeout | null>(null);

  const canteenLabel = canteenCount > 0 ? `${canteenCount} Kantin` : "Kantin";
  const navLinks = [
    { label: "Fitur", id: "fitur", href: "#fitur", icon: Sparkles },
    { label: canteenLabel, id: "kantin", href: "#kantin", icon: Store },
    { label: "Catatan", id: "catatan", href: "#catatan", icon: Utensils },
    { label: "FAQ", id: "faq", href: "#faq", icon: HelpCircle },
  ];

  // Calculate dynamic scroll offset based on viewport and navbar height
  const getScrollOffset = (): number => {
    const isDesktop = window.innerWidth >= 768;
    const baseHeight = isDesktop ? navbarHeights.desktop : navbarHeights.mobile;
    // Add CSS scroll margin (scroll-mt-20 = 80px) to account for it
    return -(baseHeight + 80);
  };

  // Measure navbar heights on mount and resize
  useEffect(() => {
    const measureHeights = () => {
      setNavbarHeights({
        desktop: 60,
        mobile: 74,
      });
    };

    measureHeights();
    window.addEventListener("resize", measureHeights);
    
    return () => {
      window.removeEventListener("resize", measureHeights);
      // Cleanup timer on unmount
      if (scrollLockTimerRef.current) {
        clearTimeout(scrollLockTimerRef.current);
      }
    };
  }, []);

  // Scroll spy to highlight active menu
  useEffect(() => {
    let frame = 0;
    let lastDetectedSection = "";
    let lastScrollY = 0;
    let scrollEndTimer: NodeJS.Timeout | null = null;

    const handleScroll = () => {
      if (frame) return;

      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const currentScrollY = window.scrollY;
        
        // Only update scrolled state if it actually changed
        const wasScrolled = lastScrollY > 20;
        const isScrolled = currentScrollY > 20;
        if (wasScrolled !== isScrolled) {
          setScrolled(isScrolled);
        }
        lastScrollY = currentScrollY;

        // Skip scroll spy during programmatic scrolling
        if (isScrollingProgrammatically) {
          return;
        }

        // IMMEDIATE check: if we're at the very top, set to beranda (no debounce)
        if (currentScrollY < 100) {
          if (lastDetectedSection !== "") {
            lastDetectedSection = "";
            setActiveSection("");
          }
          if (scrollEndTimer) {
            clearTimeout(scrollEndTimer);
            scrollEndTimer = null;
          }
          return;
        }

        const isDesktopView = window.innerWidth >= 768;

        // Desktop: NO debounce, real-time detection
        // Mobile: Keep 100ms debounce to prevent bouncing
        if (isDesktopView) {
          // Clear any pending timer
          if (scrollEndTimer) {
            clearTimeout(scrollEndTimer);
            scrollEndTimer = null;
          }

          // INSTANT detection for desktop
          const sections = ["fitur", "kantin", "catatan", "faq"]
            .map((id) => ({ id, el: document.getElementById(id) }))
            .filter((section): section is { id: string; el: HTMLElement } => Boolean(section.el));

          const baseHeight = navbarHeights.desktop;
          const activationLine = baseHeight + 100;
          
          let nextActiveSection = "";

          // Find the section that's currently in view
          for (let i = sections.length - 1; i >= 0; i--) {
            const section = sections[i];
            if (section.el.getBoundingClientRect().top <= activationLine) {
              nextActiveSection = section.id;
              break;
            }
          }

          // Only update if section changed
          if (nextActiveSection !== lastDetectedSection) {
            lastDetectedSection = nextActiveSection;
            setActiveSection(nextActiveSection);
          }
        } else {
          // Mobile: Keep debounce to prevent bouncing
          if (scrollEndTimer) {
            clearTimeout(scrollEndTimer);
          }

          scrollEndTimer = setTimeout(() => {
            const sections = ["fitur", "kantin", "catatan", "faq"]
              .map((id) => ({ id, el: document.getElementById(id) }))
              .filter((section): section is { id: string; el: HTMLElement } => Boolean(section.el));

            const baseHeight = navbarHeights.mobile;
            const activationLine = baseHeight + 100;
            
            let nextActiveSection = "";

            for (let i = sections.length - 1; i >= 0; i--) {
              const section = sections[i];
              if (section.el.getBoundingClientRect().top <= activationLine) {
                nextActiveSection = section.id;
                break;
              }
            }

            if (nextActiveSection !== lastDetectedSection) {
              lastDetectedSection = nextActiveSection;
              setActiveSection(nextActiveSection);
            }
          }, 100); // Mobile keeps 100ms debounce
        }
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (frame) window.cancelAnimationFrame(frame);
      if (scrollEndTimer) clearTimeout(scrollEndTimer);
    };
  }, [navbarHeights, isScrollingProgrammatically]);

  const handleSmoothScroll = (
    e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    targetId: string
  ) => {
    e.preventDefault();
    e.stopPropagation();

    // Clear any existing lock timer from previous clicks
    if (scrollLockTimerRef.current) {
      clearTimeout(scrollLockTimerRef.current);
      scrollLockTimerRef.current = null;
    }

    // IMMEDIATELY set target and disable scroll spy
    setIsScrollingProgrammatically(true);
    setActiveSection(targetId === "top" ? "" : targetId);

    if (targetId === "top") {
      if (scrollTo) {
        scrollTo(0, { 
          offset: 0, 
          duration: 0.8,
          onComplete: () => {
            // Lock for shorter time (100ms) for better responsiveness
            scrollLockTimerRef.current = setTimeout(() => {
              setIsScrollingProgrammatically(false);
              scrollLockTimerRef.current = null;
            }, 100);
          }
        });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
        scrollLockTimerRef.current = setTimeout(() => {
          setIsScrollingProgrammatically(false);
          scrollLockTimerRef.current = null;
        }, 900);
      }
      
      window.history.replaceState(null, "", window.location.pathname);
      return;
    }

    const targetElement = document.getElementById(targetId);
    if (targetElement) {
      const scrollOffset = getScrollOffset();
      
      if (scrollTo) {
        scrollTo(targetElement, {
          offset: scrollOffset,
          duration: 0.8,
          onComplete: () => {
            // Lock for 100ms after completion (reduced from 200ms)
            scrollLockTimerRef.current = setTimeout(() => {
              setIsScrollingProgrammatically(false);
              scrollLockTimerRef.current = null;
            }, 100);
          }
        });
      } else {
        targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
        scrollLockTimerRef.current = setTimeout(() => {
          setIsScrollingProgrammatically(false);
          scrollLockTimerRef.current = null;
        }, 900);
      }

      window.history.pushState(null, "", `#${targetId}`);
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
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className={cn(
            "pointer-events-auto flex items-center justify-between w-full max-w-5xl px-4 sm:px-6 py-2.5 rounded-full",
            "bg-white/85 backdrop-blur-md border border-[#D1D1D1]/60 shadow-sm transition-[box-shadow,background-color,border-color] duration-300",
            scrolled && "shadow-md bg-white/95 border-slate-300/80"
          )}
          suppressHydrationWarning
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
                      transition={{ 
                        type: "spring", 
                        stiffness: 400,  // ✅ Increased for faster response
                        damping: 32,     // ✅ Increased damping to prevent overshoot
                        mass: 0.8        // ✅ Added lighter mass for quicker settlement
                      }}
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
