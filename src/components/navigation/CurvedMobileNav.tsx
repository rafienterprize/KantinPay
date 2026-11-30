"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, useSpring, useMotionValueEvent } from "motion/react";
import { cn } from "@/lib/utils";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface CurvedNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
  badgeCount?: number;
}

interface CurvedMobileNavProps {
  items: CurvedNavItem[];
  activeId: string;
  zIndexClass?: string;
}

const BAR_HEIGHT = 64;
const CORNER_R = 20;
const NOTCH_HALF = 40;
const NOTCH_DEPTH = 31;

function buildNotchPath(width: number, cx: number): string {
  if (width <= 0) return "";
  const r = CORNER_R;
  const h = BAR_HEIGHT;
  const d = NOTCH_DEPTH;

  const leftStart = Math.max(r, cx - NOTCH_HALF);
  const rightEnd = Math.min(width - r, cx + NOTCH_HALF);

  const leftSpan = cx - leftStart;
  const rightSpan = rightEnd - cx;

  // Smooth cubic Bezier handles for the S-curve notch
  const lc1x = leftStart + leftSpan * 0.42;
  const lc2x = cx - leftSpan * 0.56;
  const rc1x = cx + rightSpan * 0.56;
  const rc2x = rightEnd - rightSpan * 0.42;

  return [
    `M 0 ${r}`,
    `Q 0 0 ${r} 0`,
    `L ${leftStart.toFixed(2)} 0`,
    `C ${lc1x.toFixed(2)} 0 ${lc2x.toFixed(2)} ${d} ${cx.toFixed(2)} ${d}`,
    `C ${rc1x.toFixed(2)} ${d} ${rc2x.toFixed(2)} 0 ${rightEnd.toFixed(2)} 0`,
    `L ${(width - r).toFixed(2)} 0`,
    `Q ${width} 0 ${width} ${r}`,
    `L ${width} ${h - r}`,
    `Q ${width} ${h} ${width - r} ${h}`,
    `L ${r} ${h}`,
    `Q 0 ${h} 0 ${h - r}`,
    "Z",
  ].join(" ");
}

export function CurvedMobileNav({
  items,
  activeId,
  zIndexClass = "z-50",
}: CurvedMobileNavProps) {
  const [mounted, setMounted] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const [barWidth, setBarWidth] = useState(360);

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId)
  );

  const targetCx =
    items.length > 0 ? ((activeIndex + 0.5) / items.length) * barWidth : barWidth / 2;

  const springCx = useSpring(targetCx, {
    stiffness: 380,
    damping: 30,
    mass: 0.85,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (!mounted) return;
    const el = barRef.current;
    if (!el) return;

    const measure = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setBarWidth(w);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [mounted]);

  useEffect(() => {
    springCx.set(targetCx);
  }, [targetCx, springCx]);

  // Update SVG path directly at 60fps without React re-renders
  useMotionValueEvent(springCx, "change", (latestCx) => {
    if (pathRef.current && barWidth > 0) {
      pathRef.current.setAttribute("d", buildNotchPath(barWidth, latestCx));
    }
  });

  // Ensure initial path matches after width changes
  useEffect(() => {
    if (pathRef.current && barWidth > 0) {
      pathRef.current.setAttribute("d", buildNotchPath(barWidth, springCx.get()));
    }
  }, [barWidth, springCx]);

  if (!mounted || items.length === 0) return null;

  const activeItem = items[activeIndex] || items[0];
  const ActiveIcon = activeItem.icon;

  const navContent = (
    <nav
      aria-label="Mobile Bottom Navigation"
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        transform: "translateZ(0)",
      }}
      className={cn(
        "md:hidden pointer-events-none px-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-7",
        zIndexClass
      )}
    >
      <div
        ref={barRef}
        className="relative mx-auto w-full max-w-md pointer-events-auto select-none"
        style={{ height: `${BAR_HEIGHT}px` }}
      >
        {/* Curved White Pill Background with True Transparent Notch */}
        <svg
          width={barWidth}
          height={BAR_HEIGHT}
          viewBox={`0 0 ${barWidth} ${BAR_HEIGHT}`}
          className="absolute inset-0 w-full h-full overflow-visible drop-shadow-[0_10px_28px_rgba(15,23,42,0.14)]"
          aria-hidden="true"
        >
          <path
            ref={pathRef}
            d={buildNotchPath(barWidth, targetCx)}
            fill="#FFFFFF"
            stroke="rgba(209, 209, 209, 0.55)"
            strokeWidth="1"
          />
        </svg>

        {/* Floating Active Circle Inside the Notch */}
        <motion.div
          style={{
            x: springCx,
          }}
          className="absolute top-0 left-0 -ml-6 -mt-[25px] w-12 h-12 rounded-full bg-gradient-to-br from-[#5CC0F7] to-[#38bdf8] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(92,192,247,0.5)] border-2 border-white/80 pointer-events-none z-20"
        >
          <motion.div
            key={activeItem.id}
            initial={{ scale: 0.65, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 450, damping: 24 }}
          >
            <ActiveIcon className="w-5 h-5" />
          </motion.div>
        </motion.div>

        {/* Interactive Tab Buttons */}
        <div
          className="relative z-10 grid h-full items-center"
          style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        >
          {items.map((item) => {
            const isActive = item.id === activeItem.id;
            const Icon = item.icon;

            const inner = (
              <div className="relative flex flex-col items-center justify-center w-full h-full">
                {/* Inactive Icon */}
                <span
                  className={cn(
                    "relative transition-all duration-200",
                    isActive
                      ? "opacity-0 -translate-y-4 scale-75 pointer-events-none"
                      : "opacity-100 translate-y-0 scale-100 text-slate-600"
                  )}
                >
                  <Icon className="w-[21px] h-[21px]" />
                  {item.badgeCount !== undefined && item.badgeCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-heading font-bold flex items-center justify-center shadow-xs">
                      {item.badgeCount > 9 ? "9+" : item.badgeCount}
                    </span>
                  )}
                </span>

                {/* Active Label Directly Below Floating Circle */}
                <span
                  className={cn(
                    "absolute bottom-2.5 text-[11px] font-heading font-bold tracking-tight whitespace-nowrap transition-all duration-200",
                    isActive
                      ? "opacity-100 translate-y-0 text-slate-800"
                      : "opacity-0 translate-y-2 text-slate-400 pointer-events-none"
                  )}
                >
                  {item.label}
                </span>
              </div>
            );

            if (item.href && !item.onClick) {
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-label={item.label}
                  className="h-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                >
                  {inner}
                </Link>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                onClick={item.onClick}
                className="h-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
              >
                {inner}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );

  return createPortal(navContent, document.body);
}
