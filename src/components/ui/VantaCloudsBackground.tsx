"use client";

import React, { useEffect, useRef } from "react";

interface VantaCloudsBackgroundProps {
  className?: string;
}

interface CloudLayerConfig {
  src: string;
  positionClass: string;
  parallaxX: number;
  parallaxY: number;
  driftDuration: string;
  driftDelay: string;
}

const CLOUD_LAYERS: CloudLayerConfig[] = [
  // Cloud 1: Top-right multi-puff cloud
  {
    src: "/clouds/cloud-1.svg",
    positionClass:
      "top-[4%] left-[46%] w-[50%] sm:top-[2%] sm:left-[48%] sm:w-[38%] md:top-[-2%] md:left-[49.5%] md:w-[31%]",
    parallaxX: 16,
    parallaxY: 8,
    driftDuration: "18s",
    driftDelay: "0s",
  },
  // Cloud 2: Top-left-center large foreground cloud
  {
    src: "/clouds/cloud-2.svg",
    positionClass:
      "top-[6%] left-[4%] w-[44%] sm:top-[4%] sm:left-[12%] sm:w-[34%] md:top-[3%] md:left-[19%] md:w-[25%]",
    parallaxX: 34,
    parallaxY: 16,
    driftDuration: "22s",
    driftDelay: "-4s",
  },
  // Cloud 3: Mid-right medium cloud
  {
    src: "/clouds/cloud-3.svg",
    positionClass:
      "top-[22%] right-[3%] w-[28%] sm:top-[22%] sm:right-[4%] sm:w-[20%] md:top-[24%] md:right-auto md:left-[85%] md:w-[13%]",
    parallaxX: 26,
    parallaxY: 12,
    driftDuration: "20s",
    driftDelay: "-9s",
  },
  // Cloud 4: Mid-center distant cloud
  {
    src: "/clouds/cloud-4.svg",
    positionClass:
      "top-[16%] left-[42%] w-[20%] sm:top-[16%] sm:left-[46%] sm:w-[12%] md:top-[16%] md:left-[47.5%] md:w-[7.5%]",
    parallaxX: 14,
    parallaxY: 8,
    driftDuration: "16s",
    driftDelay: "-6s",
  },
  // Cloud 5: Mid-left large foreground cloud
  {
    src: "/clouds/cloud-5.svg",
    positionClass:
      "top-[24%] left-[-2%] w-[38%] sm:top-[23%] sm:left-[1%] sm:w-[26%] md:top-[24%] md:left-[1.6%] md:w-[19%]",
    parallaxX: 38,
    parallaxY: 18,
    driftDuration: "24s",
    driftDelay: "-11s",
  },
];

export function VantaCloudsBackground({
  className = "",
}: VantaCloudsBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const parallaxRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Lightweight on-demand mouse parallax (desktop fine-pointer only; 0% CPU when idle or off-screen)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (isCoarsePointer) return;

    let isVisible = true;
    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const step = () => {
      rafId = 0;
      if (!isVisible || document.hidden) return;

      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.08;
      currentY += dy * 0.08;

      CLOUD_LAYERS.forEach((cloud, idx) => {
        const el = parallaxRefs.current[idx];
        if (!el) return;
        const x = (currentX * cloud.parallaxX).toFixed(1);
        const y = (currentY * cloud.parallaxY).toFixed(1);
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });

      // Stop the RAF loop completely once settled to keep CPU/GPU at 0%
      if (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    const scheduleStep = () => {
      if (!rafId && isVisible && !document.hidden) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isVisible) return;
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
      scheduleStep();
    };

    const handleMouseLeave = () => {
      targetX = 0;
      targetY = 0;
      scheduleStep();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        parallaxRefs.current.forEach((el) => {
          const cloudImage = el?.querySelector("img");
          if (cloudImage) {
            cloudImage.style.animationPlayState = isVisible ? "running" : "paused";
          }
        });
        if (!isVisible && rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: "300px 0px" }
    );
    observer.observe(container);

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 w-full h-full overflow-hidden pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <style>{`
        @keyframes kpCloudDrift {
          0%, 100% { transform: translate3d(0px, 0px, 0); }
          50% { transform: translate3d(20px, -7px, 0); }
        }
      `}</style>

      {/* Layer 1: Lightweight Sky Background */}
      <img
        src="/hero-sky-bg.jpg"
        alt=""
        decoding="async"
        loading="eager"
        width={1920}
        height={1080}
        className="absolute inset-0 w-full h-full object-cover object-center select-none"
      />

      {/* Layer 2: Soft atmospheric sky glow (pure CSS, replaces heavy WebGL Vanta shader) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 50% 10%, rgba(255,255,255,0.45) 0%, rgba(214,239,255,0.18) 55%, transparent 100%)",
        }}
      />

      {/* Layer 3: 5 Tight-Cropped Vector Clouds (CSS drift + on-demand mouse parallax) */}
      {CLOUD_LAYERS.map((cloud, idx) => (
        <div
          key={cloud.src}
          ref={(el) => {
            parallaxRefs.current[idx] = el;
          }}
          className={`absolute ${cloud.positionClass}`}
        >
          <img
            src={cloud.src}
            alt=""
            decoding="async"
            loading="eager"
            width={800}
            height={600}
            className="w-full h-auto select-none kp-cloud-drift"
            style={{
              animation: `kpCloudDrift ${cloud.driftDuration} ease-in-out ${cloud.driftDelay} infinite`,
              willChange: "transform",
              transform: "translateZ(0)",
            }}
          />
        </div>
      ))}

      {/* Layer 4: Smooth bottom transition fade into the marquee strip */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white via-white/60 to-transparent pointer-events-none" />
    </div>
  );
}
