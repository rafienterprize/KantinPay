"use client";

import React, { useEffect, useRef } from "react";

interface VantaEffect {
  destroy: () => void;
  resize?: () => void;
}

interface VantaCloudsBackgroundProps {
  className?: string;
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
        // Vanta.js reads window.THREE as a fallback in some builds
        (window as unknown as { THREE?: typeof THREE }).THREE = THREE;

        const vantaModule = (await import(
          // @ts-expect-error vanta does not ship TypeScript declarations
          "vanta/dist/vanta.clouds.min"
        )) as {
          default?: (options: Record<string, unknown>) => VantaEffect;
        };

        const CLOUDS = vantaModule.default;
        if (isCancelled || !containerRef.current || typeof CLOUDS !== "function") {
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
          // Soft sky-blue & white clouds matching KantinPay + hero-bg.svg
          backgroundColor: 0xffffff,
          skyColor: 0x6ec9f9,
          cloudColor: 0xeef8ff,
          cloudShadowColor: 0x99d6f8,
          sunColor: 0xffffff,
          sunGlareColor: 0xd6efff,
          sunlightColor: 0xeaf7ff,
          speed: 0.9,
        });
      } catch {
        // Gracefully keep hero-bg.svg visible when WebGL is unavailable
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

      {/* Animated Sky Layer: Vanta.js CLOUDS blended over the sky & softly masked toward the bottom */}
      <div
        ref={containerRef}
        className="absolute inset-0 w-full h-full opacity-55 mix-blend-screen"
        style={{
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.75) 48%, rgba(0,0,0,0) 88%)",
          maskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.75) 48%, rgba(0,0,0,0) 88%)",
        }}
      />

      {/* Gentle readability overlay & seamless bottom fade into the marquee strip */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-white/15 to-white/90 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-white/55 via-white/25 to-transparent pointer-events-none lg:block hidden" />
    </div>
  );
}
