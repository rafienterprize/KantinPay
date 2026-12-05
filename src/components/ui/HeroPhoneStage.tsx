"use client";

import React, { useEffect, useRef } from "react";
import { motion } from "motion/react";

interface HeroPhoneStageProps {
  children: React.ReactNode;
}

export function HeroPhoneStage({ children }: HeroPhoneStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);

  // Smooth interactive 3D tilt following cursor on desktop
  useEffect(() => {
    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      if (window.innerWidth < 768) return;
      targetX = (e.clientX / window.innerWidth - 0.5) * 2; // -1 .. 1
      targetY = (e.clientY / window.innerHeight - 0.5) * 2; // -1 .. 1
    };

    const handleMouseLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    const animate = () => {
      currentX += (targetX - currentX) * 0.075;
      currentY += (targetY - currentY) * 0.075;

      if (stageRef.current) {
        const rotateY = currentX * 8; // deg
        const rotateX = -currentY * 6; // deg
        const translateX = currentX * 10; // px
        stageRef.current.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(${translateX.toFixed(2)}px, 0, 0)`;
      }

      rafId = window.requestAnimationFrame(animate);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  return (
    <div
      ref={stageRef}
      className="relative flex flex-col items-center justify-center will-change-transform"
    >
      {/* Gentle continuous floating + subtle sway (scaled cleanly for balanced hero proportions) */}
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.82 }}
        animate={{
          opacity: 1,
          y: [0, -10, 0],
          rotate: [0, 0.9, 0, -0.9, 0],
          scale: 0.85,
        }}
        transition={{
          opacity: { duration: 0.6, ease: "easeOut" },
          scale: { duration: 0.6, ease: "easeOut" },
          y: { duration: 4.2, repeat: Infinity, ease: "easeInOut" },
          rotate: { duration: 5.5, repeat: Infinity, ease: "easeInOut" },
        }}
        whileHover={{ scale: 0.87 }}
        className="relative z-10 origin-center -my-6 sm:-my-8"
      >
        {children}
      </motion.div>

      {/* Soft ground shadow that breathes in sync with the floating phone */}
      <motion.div
        aria-hidden="true"
        animate={{ scaleX: [1, 0.86, 1], opacity: [0.22, 0.12, 0.22] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
        className="mt-1 w-40 h-3.5 rounded-full bg-sky-900/25 blur-md pointer-events-none"
      />
    </div>
  );
}
