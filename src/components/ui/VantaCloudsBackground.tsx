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

interface CloudLayerConfig {
  src: string;
  /** Mouse tracking parallax strength in px (larger = closer foreground cloud) */
  parallaxX: number;
  parallaxY: number;
  /** Gentle continuous wind drift amplitude in px */
  driftX: number;
  driftY: number;
  /** Wind drift speed multiplier */
  speed: number;
  /** Initial phase offset in radians */
  phase: number;
}

const CLOUD_LAYERS: CloudLayerConfig[] = [
  // Cloud 1: Top-right distant cloud
  {
    src: "/clouds/cloud-1.svg",
    parallaxX: 18,
    parallaxY: 10,
    driftX: 22,
    driftY: 5,
    speed: 0.45,
    phase: 0.4,
  },
  // Cloud 2: Top-left-center large foreground cloud
  {
    src: "/clouds/cloud-2.svg",
    parallaxX: 44,
    parallaxY: 22,
    driftX: 34,
    driftY: 8,
    speed: 0.35,
    phase: 1.7,
  },
  // Cloud 3: Mid-right medium cloud
  {
    src: "/clouds/cloud-3.svg",
    parallaxX: 32,
    parallaxY: 16,
    driftX: 28,
    driftY: 6,
    speed: 0.42,
    phase: 3.1,
  },
  // Cloud 4: Mid-center distant cloud
  {
    src: "/clouds/cloud-4.svg",
    parallaxX: 20,
    parallaxY: 11,
    driftX: 20,
    driftY: 5,
    speed: 0.5,
    phase: 4.5,
  },
  // Cloud 5: Mid-left large foreground cloud (above hero badge)
  {
    src: "/clouds/cloud-5.svg",
    parallaxX: 48,
    parallaxY: 24,
    driftX: 30,
    driftY: 7,
    speed: 0.38,
    phase: 2.3,
  },
];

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
  const vantaContainerRef = useRef<HTMLDivElement>(null);
  const cloudRefs = useRef<(HTMLImageElement | null)[]>([]);

  // 1. Subtle Vanta.js CLOUDS WebGL sky atmosphere
  useEffect(() => {
    let vantaEffect: VantaEffect | null = null;
    let isCancelled = false;

    const initVanta = async () => {
      if (!vantaContainerRef.current) return;

      try {
        const THREE = await import("three");
        (window as unknown as { THREE?: typeof THREE }).THREE = THREE;

        const vantaModule = await import(
          // @ts-expect-error vanta does not ship TypeScript declarations
          "vanta/dist/vanta.clouds.min"
        );

        const CLOUDS = resolveCloudsFactory(vantaModule);
        if (isCancelled || !vantaContainerRef.current || !CLOUDS) {
          return;
        }

        vantaEffect = CLOUDS({
          el: vantaContainerRef.current,
          THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200.0,
          minWidth: 200.0,
          backgroundColor: 0xffffff,
          skyColor: 0x6ec9f9,
          cloudColor: 0xeef8ff,
          cloudShadowColor: 0x8fd2f7,
          sunColor: 0xffffff,
          sunGlareColor: 0xd6efff,
          sunlightColor: 0xeaf7ff,
          speed: 0.8,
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

  // 2. Per-cloud 60fps continuous wind drift + interactive mouse/touch parallax tracking
  useEffect(() => {
    let rafId = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    const startTime = performance.now();

    const handlePointerMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2; // -1 .. 1
      const ny = (e.clientY / window.innerHeight - 0.5) * 2; // -1 .. 1
      targetMouseX = nx;
      targetMouseY = ny;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        targetMouseX = (touch.clientX / window.innerWidth - 0.5) * 2;
        targetMouseY = (touch.clientY / window.innerHeight - 0.5) * 2;
      }
    };

    const handleMouseLeave = () => {
      targetMouseX = 0;
      targetMouseY = 0;
    };

    const animate = (now: number) => {
      const elapsed = (now - startTime) / 1000;

      // Smooth exponential lerp for silky cursor tracking
      currentMouseX += (targetMouseX - currentMouseX) * 0.065;
      currentMouseY += (targetMouseY - currentMouseY) * 0.065;

      CLOUD_LAYERS.forEach((cloud, index) => {
        const el = cloudRefs.current[index];
        if (!el) return;

        const driftX = Math.sin(elapsed * cloud.speed + cloud.phase) * cloud.driftX;
        const driftY = Math.cos(elapsed * (cloud.speed * 0.8) + cloud.phase) * cloud.driftY;

        const x = driftX + currentMouseX * cloud.parallaxX;
        const y = driftY + currentMouseY * cloud.parallaxY;

        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      });

      rafId = window.requestAnimationFrame(animate);
    };

    window.addEventListener("mousemove", handlePointerMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  return (
    <div
      className={`absolute inset-0 w-full h-full overflow-hidden pointer-events-none ${className}`}
      aria-hidden="true"
    >
      {/* Layer 1: Base Sky Background from Untitled design.svg (without static frozen clouds) */}
      <img
        src="/hero-sky-bg.jpg"
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-center select-none"
      />

      {/* Layer 2: Soft Vanta.js CLOUDS WebGL sky ambiance */}
      <div
        ref={vantaContainerRef}
        className="absolute inset-0 w-full h-full opacity-30"
        style={{
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.45) 45%, rgba(0,0,0,0) 80%)",
          maskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.45) 45%, rgba(0,0,0,0) 80%)",
        }}
      />

      {/* Layer 3: 5 Individual Vector Clouds from Untitled design.svg (each independently animated & mouse-tracked) */}
      {CLOUD_LAYERS.map((cloud, idx) => (
        <img
          key={cloud.src}
          ref={(el) => {
            cloudRefs.current[idx] = el;
          }}
          src={cloud.src}
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center select-none will-change-transform"
        />
      ))}

      {/* Layer 4: Smooth bottom transition fade into the marquee strip */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white via-white/60 to-transparent pointer-events-none" />
    </div>
  );
}
