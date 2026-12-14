"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

interface ScrollToOptions {
  offset?: number;
  duration?: number;
  immediate?: boolean;
  onComplete?: () => void;
}

interface LenisContextType {
  lenis: Lenis | null;
  scrollTo: (target: string | number | HTMLElement, options?: ScrollToOptions) => void;
}

const LenisContext = createContext<LenisContextType>({
  lenis: null,
  scrollTo: () => {},
});

export function useLenisScroll() {
  return useContext(LenisContext);
}

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lenisInstance, setLenisInstance] = useState<Lenis | null>(null);
  const pathname = usePathname();

  const isDashboardRoute =
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/student") ||
    pathname?.startsWith("/teacher") ||
    pathname?.startsWith("/merchant");

  useEffect(() => {
    // Register GSAP ScrollTrigger
    gsap.registerPlugin(ScrollTrigger);

    // Disable Lenis on dashboard routes (they use locked app-shell scrolling)
    // and on mobile / touch / reduced-motion devices for best battery & FPS
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const isSmallScreen = window.innerWidth < 768;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isDashboardRoute || isCoarsePointer || isSmallScreen || prefersReducedMotion) {
      setLenisInstance(null);
      return;
    }

    let lenis: Lenis | null = null;
    let frame = 0;

    // Delay Lenis initialization until after hydration is complete
    // This prevents scroll hijacking during page load and reduces layout thrashing
    const timeoutId = setTimeout(() => {
      // Initialize Lenis smooth scrolling on desktop landing pages only
      lenis = new Lenis({
        autoRaf: true,
        anchors: true,
        duration: 1.1,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: "vertical",
        gestureOrientation: "vertical",
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.5,
      });

      frame = window.requestAnimationFrame(() => setLenisInstance(lenis));

      // @ts-expect-error global window lenis attachment
      window.__lenis = lenis;

      // Sync Lenis scroll with GSAP ScrollTrigger
      lenis.on("scroll", ScrollTrigger.update);
    }, 0); // Use setTimeout to defer to next frame, after React hydration

    return () => {
      clearTimeout(timeoutId);
      if (frame) window.cancelAnimationFrame(frame);
      if (lenis) {
        lenis.destroy();
        // @ts-expect-error global window lenis cleanup
        window.__lenis = null;
      }
    };
  }, [isDashboardRoute]);

  // Scroll to top smoothly on page transition
  useEffect(() => {
    // Skip scroll reset on first mount to prevent hydration jumps
    if (lenisInstance) {
      lenisInstance.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, lenisInstance]);

  const scrollTo = (
    target: string | number | HTMLElement,
    options: ScrollToOptions = {}
  ) => {
    const targetOffset = options.offset ?? -85;
    const targetDuration = options.duration ?? 1.25;

    let targetEl: HTMLElement | null = null;
    if (target instanceof HTMLElement) {
      targetEl = target;
    } else if (typeof target === "string" && target.startsWith("#")) {
      targetEl =
        document.getElementById(target.slice(1)) ||
        (document.querySelector(target) as HTMLElement | null);
    }

    if (lenisInstance) {
      try {
        if (targetEl) {
          lenisInstance.scrollTo(targetEl, {
            offset: targetOffset,
            duration: targetDuration,
            immediate: options.immediate ?? false,
            onComplete: options.onComplete,
          });
        } else {
          lenisInstance.scrollTo(target, {
            offset: targetOffset,
            duration: targetDuration,
            immediate: options.immediate ?? false,
            onComplete: options.onComplete,
          });
        }
      } catch (err) {
        console.warn("Lenis scrollTo fallback triggered:", err);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
          window.setTimeout(() => options.onComplete?.(), targetDuration * 1000);
        } else if (typeof target === "number") {
          window.scrollTo({ top: target, behavior: "smooth" });
          window.setTimeout(() => options.onComplete?.(), targetDuration * 1000);
        }
      }
    } else {
      // Fallback
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        window.setTimeout(() => options.onComplete?.(), targetDuration * 1000);
      } else if (typeof target === "number") {
        window.scrollTo({ top: target, behavior: "smooth" });
        window.setTimeout(() => options.onComplete?.(), targetDuration * 1000);
      }
    }
  };

  return (
    <LenisContext.Provider value={{ lenis: lenisInstance, scrollTo }}>
      {children}
    </LenisContext.Provider>
  );
}
