"use client";

import React, { useRef, useState, useEffect, useLayoutEffect } from "react";
import { cn } from "@/lib/utils";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

interface PhoneMockupProps {
  children: React.ReactNode;
  className?: string;
  screenClassName?: string;
}

const DESIGN_WIDTH = 320;
const DESIGN_HEIGHT = 660;

export function PhoneMockup({
  children,
  className,
  screenClassName,
}: PhoneMockupProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(1);

  useIsomorphicLayoutEffect(() => {
    const el = outerRef.current;
    if (!el) return;

    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setScale(w / DESIGN_WIDTH);
      }
    };

    updateScale();

    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    window.addEventListener("resize", updateScale);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, []);

  return (
    <div
      ref={outerRef}
      style={{
        width: "min(320px, 85vw, max(175px, calc((100svh - 124px) * 388 / 800)))",
      }}
      className={cn(
        "relative max-w-full aspect-[388/800] select-none mx-auto",
        className
      )}
    >
      {/* Fixed-proportion inner phone scaled smoothly to fit any zoom level */}
      <div
        style={{
          width: `${DESIGN_WIDTH}px`,
          height: `${DESIGN_HEIGHT}px`,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
        className="absolute top-0 left-0"
      >
        {/* Screen Area (Behind the Frame) */}
        <div
          className={cn(
            "absolute inset-0 overflow-hidden bg-white flex flex-col z-10",
            screenClassName
          )}
          style={{
            top: "1.75%",
            bottom: "1.75%",
            left: "4.38%",
            right: "4.38%",
            borderRadius: "36px",
          }}
        >
          {/* Status bar row aligned with the Dynamic Island */}
          <div className="pt-2 px-5 pb-1 flex items-center justify-between text-[11px] font-heading font-semibold text-slate-800 shrink-0 select-none z-10">
            <span>09:41</span>
            {/* Spacer for dynamic island */}
            <div className="w-20" />
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>100%</span>
            </div>
          </div>

          {/* Dynamic Children Content inside Screen */}
          <div className="flex-1 overflow-hidden flex flex-col">
            {children}
          </div>

          {/* Modern Gesture Home Indicator Line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 w-28 h-1 rounded-full bg-slate-900/75 z-20"
          />
        </div>

        {/* Frame Image Overlay on Top with Transparent Screen Window */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/phone-frame.png"
          alt="Phone Frame"
          className="absolute inset-0 w-full h-full pointer-events-none z-20 select-none drop-shadow-2xl"
          draggable={false}
        />
      </div>
    </div>
  );
}
