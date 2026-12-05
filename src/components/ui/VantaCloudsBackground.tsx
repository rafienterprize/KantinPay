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
          // Tuned to KantinPay's bright sky-blue & white palette (#5CC0F7 / #D6EFFF / #FFFFFF)
          backgroundColor: 0xffffff,
          skyColor: 0x6ec9f9,
          cloudColor: 0xe6f5ff,
          cloudShadowColor: 0x8fd2f7,
          sunColor: 0xffffff,
          sunGlareColor: 0xd6efff,
          sunlightColor: 0xeaf7ff,
          speed: 0.85,
        });
      } catch {
        // Gracefully fall back to the CSS sky gradient when WebGL is unavailable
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
      {/* WebGL Vanta Clouds canvas mount */}
      <div
        ref={containerRef}
        className="w-full h-full bg-gradient-to-b from-[#D6EFFF] via-[#EBF7FF] to-[#FFFFFF]"
      />
      {/* Subtle readability veil + seamless fade into the next white section */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-white/15 to-white pointer-events-none" />
    </div>
  );
}
