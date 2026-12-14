"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, useSpring, useMotionValueEvent } from "motion/react";
import { cn } from "@/lib/utils";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

// Persist last horizontal notch position across page mounts so the curved
// cutout & floating circle glide smoothly between App Router navigations.
let lastNotchCx: number | null = null;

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
const CORNER_R = 16;
const INNER_PAD = 20;
const CIRCLE_SIZE = 44; // radius = 22px, centered right at y = 0 (top: -22px)
const NOTCH_R = 27.5;   // exact concentric circular cradle (5.5px uniform gap)
const FILLET_R = 11;    // tangent shoulder fillet radius

function buildFlatPath(width: number): string {
  if (width <= 0) return "";
  const r = CORNER_R;
  const h = BAR_HEIGHT;
  return [
    `M 0 ${r}`,
    `Q 0 0 ${r} 0`,
    `L ${(width - r).toFixed(2)} 0`,
    `Q ${width} 0 ${width} ${r}`,
    `L ${width} ${h - r}`,
    `Q ${width} ${h} ${width - r} ${h}`,
    `L ${r} ${h}`,
    `Q 0 ${h} 0 ${h - r}`,
    "Z",
  ].join(" ");
}

function buildNotchPath(width: number, cx: number): string {
  if (width <= 0) return "";
  const r = CORNER_R;
  const h = BAR_HEIGHT;

  // Exact tangent circle-to-circle geometry so the cutout is a TRUE circular arc (not oval)
  const sumR = NOTCH_R + FILLET_R;
  const fullDx = Math.sqrt(sumR * sumR - FILLET_R * FILLET_R); // ~36.9px

  // Scale down proportionally only on ultra-narrow viewports so edge tabs stay symmetric
  const maxAvailableHalf = Math.min(cx - r, width - r - cx);
  const scale = Math.min(1, Math.max(0.65, maxAvailableHalf / fullDx));

  const Rn = NOTCH_R * scale;
  const Rf = FILLET_R * scale;
  const dx = fullDx * scale;
  const ratio = Rn / (Rn + Rf);
  const tx = dx * ratio;
  const ty = Rf * ratio;

  const leftStart = cx - dx;
  const rightEnd = cx + dx;

  return [
    `M 0 ${r}`,
    `Q 0 0 ${r} 0`,
    `L ${leftStart.toFixed(2)} 0`,
    `A ${Rf.toFixed(2)} ${Rf.toFixed(2)} 0 0 1 ${(cx - tx).toFixed(2)} ${ty.toFixed(2)}`,
    `A ${Rn.toFixed(2)} ${Rn.toFixed(2)} 0 0 0 ${(cx + tx).toFixed(2)} ${ty.toFixed(2)}`,
    `A ${Rf.toFixed(2)} ${Rf.toFixed(2)} 0 0 1 ${rightEnd.toFixed(2)} 0`,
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

  const rawActiveIndex = activeId
    ? items.findIndex((item) => item.id === activeId)
    : -1;
  const hasActive = rawActiveIndex >= 0;
  const activeIndex = hasActive ? rawActiveIndex : 0;

  const usableWidth = Math.max(0, barWidth - INNER_PAD * 2);
  const targetCx =
    items.length > 0
      ? INNER_PAD + ((activeIndex + 0.5) / items.length) * usableWidth
      : barWidth / 2;

  const springCx = useSpring(lastNotchCx ?? targetCx, {
    stiffness: 380,
    damping: 30,
    mass: 0.8,
  });

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (!mounted) return;
    const el = barRef.current;
    if (!el) return;

    const measure = () => {
      // Use clientWidth (unscaled CSS layout width) instead of getBoundingClientRect().width
      // so transformed mobile simulators or zoomed viewports never misalign the SVG notch and circle.
      const w = el.clientWidth;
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
    if (!mounted) return;
    springCx.set(targetCx);
    if (hasActive && barWidth > 0) {
      lastNotchCx = targetCx;
    }
  }, [targetCx, springCx, mounted, hasActive, barWidth]);

  // Update SVG path directly at 60fps without React re-renders
  useMotionValueEvent(springCx, "change", (latestCx) => {
    if (pathRef.current && barWidth > 0) {
      pathRef.current.setAttribute(
        "d",
        hasActive ? buildNotchPath(barWidth, latestCx) : buildFlatPath(barWidth)
      );
    }
  });

  // Ensure initial path matches after width or active state changes
  useEffect(() => {
    if (pathRef.current && barWidth > 0) {
      pathRef.current.setAttribute(
        "d",
        hasActive ? buildNotchPath(barWidth, springCx.get()) : buildFlatPath(barWidth)
      );
    }
  }, [barWidth, springCx, hasActive]);

  if (!mounted || items.length === 0) return null;

  const activeItem = hasActive ? items[activeIndex] : null;
  const ActiveIcon = activeItem?.icon ?? null;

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
            d={hasActive ? buildNotchPath(barWidth, targetCx) : buildFlatPath(barWidth)}
            fill="#FFFFFF"
            stroke="rgba(209, 209, 209, 0.55)"
            strokeWidth="1"
          />
        </svg>

        {/* Floating Active Circle Inside the Notch */}
        {hasActive && activeItem && ActiveIcon && (
          <motion.div
            style={{
              x: springCx,
              width: `${CIRCLE_SIZE}px`,
              height: `${CIRCLE_SIZE}px`,
              marginLeft: `-${CIRCLE_SIZE / 2}px`,
              top: `-${CIRCLE_SIZE / 2}px`,
            }}
            className="absolute left-0 rounded-full bg-gradient-to-br from-[#5CC0F7] to-[#38bdf8] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(92,192,247,0.5)] border-2 border-white/85 pointer-events-none z-20"
          >
            <motion.div
              key={activeItem.id}
              initial={{ scale: 0.65, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 32, mass: 0.8 }}
            >
              <ActiveIcon className="w-[19px] h-[19px]" />
            </motion.div>
          </motion.div>
        )}

        {/* Interactive Tab Buttons */}
        <div
          className="relative z-10 grid h-full items-center"
          style={{
            paddingLeft: `${INNER_PAD}px`,
            paddingRight: `${INNER_PAD}px`,
            gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
          }}
        >
          {items.map((item) => {
            const isActive = Boolean(activeItem && item.id === activeItem.id);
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
