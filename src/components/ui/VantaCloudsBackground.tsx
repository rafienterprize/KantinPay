"use client";

import React, { useEffect, useRef } from "react";

interface VantaEffect {
  destroy: () => void;
  resize?: () => void;
}

type VantaCloudsFactory = (options: Record<string, unknown>) => VantaEffect;

interface VantaCloudsBackgroundProps {
  className?: string;
}

function resolveCloudsFactory(mod: unknown): VantaCloudsFactory | null {
  if (typeof mod === "function") return mod as VantaCloudsFactory;
  if (mod && typeof mod === "object") {
    const record = mod as Record<string, unknown>;
    if (typeof record.default === "function") {
      return record.default as VantaCloudsFactory;
    }
    if (record.default && typeof record.default === "object") {
      const nested = record.default as Record<string, unknown>;
      if (typeof nested.default === "function") {
        return nested.default as VantaCloudsFactory;
      }
    }
  }
  const win = window as unknown as {
    VANTA?: { CLOUDS?: VantaCloudsFactory };
    _vantaEffect?: { default?: VantaCloudsFactory } | VantaCloudsFactory;
  };
  if (typeof win.VANTA?.CLOUDS === "function") return win.VANTA.CLOUDS;
  if (typeof win._vantaEffect === "function") return win._vantaEffect;
  if (typeof win._vantaEffect?.default === "function") {
    return win._vantaEffect.default;
  }
  return null;
}

export function VantaCloudsBackground({
  className = "",
}: VantaCloudsBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let vantaEffect: VantaEffect | null = null;
    let isCancelled = false;

    const initVanta = async () => {
      if (!containerRef.current) return;

      try {
        const THREE = await import("three");
        // Vanta.js reads window.THREE as a fallback in UMD builds
        (window as unknown as { THREE?: typeof THREE }).THREE = THREE;

        const vantaModule = await import(
          // @ts-expect-error vanta does not ship TypeScript declarations
          "vanta/dist/vanta.clouds.min"
        );

        const CLOUDS = resolveCloudsFactory(vantaModule);
        if (isCancelled || !containerRef.current || !CLOUDS) {
          return;
        }

        vantaEffect = CLOUDS({
          el: containerRef.current,
          THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200.0,
          minWidth: 200.0,
          // Distinct 3D cloud depth in KantinPay's sky-blue palette (#5CC0F7 / #D6EFFF / #FFFFFF)
          backgroundColor: 0xffffff,
          skyColor: 0x5cc0f7,
          cloudColor: 0xedf7ff,
          cloudShadowColor: 0x3b8ec8,
          sunColor: 0xffffff,
          sunGlareColor: 0xbfe7ff,
          sunlightColor: 0xe6f5ff,
          speed: 1.0,
        });
      } catch (err) {
        if (process.env.NODE_ENV === "development") {
          console.error("Vanta Clouds init error:", err);
        }
      }
    };

    initVanta();

    return () => {
      isCancelled = true;
      if (vantaEffect) {
        try {
          vantaEffect.destroy();
        } catch {
          // ignore cleanup errors
        }
        vantaEffect = null;
      }
    };
  }, []);

  return (
    <div
      className={`absolute inset-0 w-full h-full overflow-hidden pointer-events-none ${className}`}
      aria-hidden="true"
    >
      {/* Base Layer: Custom Hero SVG Illustration (Untitled design.svg) */}
      <img
        src="/hero-bg.svg"
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-bottom select-none"
      />

      {/* Animated Interactive Sky Layer: Vanta.js CLOUDS with mouse/touch tracking */}
      <div
        ref={containerRef}
        className="absolute inset-0 w-full h-full opacity-75"
        style={{
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.82) 52%, rgba(0,0,0,0) 90%)",
          maskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.82) 52%, rgba(0,0,0,0) 90%)",
        }}
      />

      {/* Subtle left readability glow & smooth bottom fade into the marquee strip */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/15 via-transparent to-white/95 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-white/50 via-white/20 to-transparent pointer-events-none hidden lg:block" />
    </div>
  );
}
