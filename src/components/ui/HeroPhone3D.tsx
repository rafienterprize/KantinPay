"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type * as ThreeTypes from "three";

interface HeroPhone3DProps {
  children: React.ReactNode;
  /** Subtle default Y-axis resting angle in radians (negative tilts left, positive tilts right) */
  restAngle?: number;
}

const SCREEN_PX_W = 276;
const SCREEN_PX_H = 599;
const SCREEN_MM_W = 65.4;
const SCREEN_MM_H = 143.0;

// Module-level singleton cache so the GLB is fetched & parsed only ONCE for capable desktops
let cachedModelPromise: Promise<ThreeTypes.Group> | null = null;

function shouldUseLightweightFrame(): boolean {
  if (typeof window === "undefined") return true;
  // Use lightweight pure-CSS iPhone frame on phones/tablets; keep real 3D GLB (with low-power on-demand rendering) on desktop
  return window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;
}

function PhoneScreenContent({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative w-full h-full flex flex-col bg-[#F8FAFC] overflow-hidden select-none">
      {/* iOS Status Bar + Dynamic Island */}
      <div className="h-9 px-5 flex items-center justify-between bg-[#F8FAFC] shrink-0 relative">
        <span className="text-[10px] font-heading font-bold text-slate-900">
          09:41
        </span>
        <div className="w-[74px] h-[20px] rounded-full bg-slate-950 absolute left-1/2 -translate-x-1/2 top-2" />
        <div className="flex items-center gap-1 text-[9px] font-heading font-bold text-slate-900">
          <span>100%</span>
        </div>
      </div>

      {/* Exact Unchanged KantinPay Screen Content */}
      <div className="flex-1 min-h-0 relative flex flex-col overflow-hidden pb-[18px]">
        {children}
      </div>

      {/* iPhone Bottom Gesture Home Indicator Bar (explicit inline style so always crisp & visible) */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          bottom: "6px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "98px",
          height: "4px",
          borderRadius: "9999px",
          backgroundColor: "rgba(15, 23, 42, 0.85)",
          zIndex: 30,
          pointerEvents: "none",
        }}
      />
    </div>
  );
}

/** Pure-CSS lightweight Titanium iPhone frame for mobile & low-spec devices (0% WebGL GPU) */
function LightweightPhoneFrame({
  children,
  restAngle,
}: {
  children: React.ReactNode;
  restAngle: number;
}) {
  const tiltDeg = Math.round(restAngle * 22);
  return (
    <div className="relative w-full flex flex-col items-center justify-center py-2">
      <div
        className="kp-phone-float relative rounded-[48px] p-[9px] bg-gradient-to-b from-slate-700 via-slate-900 to-slate-800 shadow-[0_24px_48px_-14px_rgba(15,23,42,0.35)] ring-1 ring-white/20"
        style={{
          width: `${SCREEN_PX_W + 18}px`,
          height: `${SCREEN_PX_H + 18}px`,
          transform: `perspective(1100px) rotateY(${tiltDeg}deg)`,
        }}
      >
        {/* Subtle titanium side buttons */}
        <div className="absolute -left-[2.5px] top-28 w-[3px] h-9 rounded-l bg-slate-700" />
        <div className="absolute -left-[2.5px] top-40 w-[3px] h-11 rounded-l bg-slate-700" />
        <div className="absolute -right-[2.5px] top-36 w-[3px] h-14 rounded-r bg-slate-700" />

        <div className="w-full h-full rounded-[40px] overflow-hidden bg-[#F8FAFC] ring-1 ring-black/60">
          <PhoneScreenContent>{children}</PhoneScreenContent>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="mt-4 w-44 h-4 rounded-full bg-sky-900/20 blur-md pointer-events-none"
      />
    </div>
  );
}

export function HeroPhone3D({
  children,
  restAngle = -0.14,
}: HeroPhone3DProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const isNearViewportRef = useRef<boolean>(true);
  const [portalEl, setPortalEl] = useState<HTMLDivElement | null>(null);
  const [modelReady, setModelReady] = useState(false);
  const [useLightweight, setUseLightweight] = useState<boolean>(true);
  const [isNearViewport, setIsNearViewport] = useState<boolean>(true);

  // Detect device capability on mount
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setUseLightweight(shouldUseLightweightFrame());
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  // Track visibility ONLY to pause idle float & mouse RAF when off-screen
  // (NEVER destroy/rebuild the WebGL context on scroll, which causes 200-400ms stutter!)
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        isNearViewportRef.current = visible;
        setIsNearViewport(visible);
      },
      { rootMargin: "300px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Mount Three.js + GLB ONCE on capable desktops (0ms scroll-back stutter!)
  useEffect(() => {
    if (useLightweight) {
      const frame = window.requestAnimationFrame(() => {
        setModelReady(false);
        setPortalEl(null);
      });
      return () => window.cancelAnimationFrame(frame);
    }

    const container = stageRef.current;
    if (!container) return;

    let isDisposed = false;
    let rafId = 0;
    let cleanupFn: (() => void) | null = null;

    const init3D = async () => {
      const [THREE, { GLTFLoader }, { CSS3DRenderer, CSS3DObject }, { RoomEnvironment }] =
        await Promise.all([
          import("three"),
          import("three/examples/jsm/loaders/GLTFLoader.js"),
          import("three/examples/jsm/renderers/CSS3DRenderer.js"),
          import("three/examples/jsm/environments/RoomEnvironment.js"),
        ]);

      if (isDisposed || !stageRef.current) return;

      const width = container.clientWidth || 380;
      const height = container.clientHeight || 560;

      const camera = new THREE.PerspectiveCamera(28, width / height, 10, 2000);
      camera.position.set(0, 0, 365);

      const glScene = new THREE.Scene();
      const glRenderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
      // Cap pixel ratio at 1.25 to keep integrated GPU cool & fan silent
      glRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      glRenderer.setSize(width, height);
      glRenderer.outputEncoding = THREE.sRGBEncoding;
      glRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      glRenderer.toneMappingExposure = 1.25;
      glRenderer.domElement.style.position = "absolute";
      glRenderer.domElement.style.inset = "0";
      glRenderer.domElement.style.width = "100%";
      glRenderer.domElement.style.height = "100%";
      glRenderer.domElement.style.pointerEvents = "none";
      container.appendChild(glRenderer.domElement);

      const pmremGenerator = new THREE.PMREMGenerator(glRenderer);
      const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      glScene.environment = envRT.texture;
      pmremGenerator.dispose();

      glScene.add(new THREE.AmbientLight(0xffffff, 0.85));

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
      keyLight.position.set(160, 220, 260);
      glScene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x5cc0f7, 0.9);
      rimLight.position.set(-180, 90, 120);
      glScene.add(rimLight);

      const backFillLight = new THREE.DirectionalLight(0xd6efff, 0.7);
      backFillLight.position.set(0, -140, 180);
      glScene.add(backFillLight);

      const cssScene = new THREE.Scene();
      const cssRenderer = new CSS3DRenderer();
      cssRenderer.setSize(width, height);
      cssRenderer.domElement.style.position = "absolute";
      cssRenderer.domElement.style.inset = "0";
      cssRenderer.domElement.style.width = "100%";
      cssRenderer.domElement.style.height = "100%";
      cssRenderer.domElement.style.pointerEvents = "none";
      container.appendChild(cssRenderer.domElement);

      const screenDiv = document.createElement("div");
      screenDiv.style.width = `${SCREEN_PX_W}px`;
      screenDiv.style.height = `${SCREEN_PX_H}px`;
      screenDiv.style.borderRadius = "46px";
      screenDiv.style.overflow = "hidden";
      screenDiv.style.backgroundColor = "#F8FAFC";
      screenDiv.style.backfaceVisibility = "hidden";
      screenDiv.style.pointerEvents = "auto";
      setPortalEl(screenDiv);

      const cssScreenObj = new CSS3DObject(screenDiv);
      cssScreenObj.scale.set(
        SCREEN_MM_W / SCREEN_PX_W,
        SCREEN_MM_H / SCREEN_PX_H,
        1
      );
      cssScreenObj.position.set(0, 0, 4.46);

      const cssPhoneGroup = new THREE.Group();
      cssPhoneGroup.add(cssScreenObj);
      cssScene.add(cssPhoneGroup);

      const glPhoneGroup = new THREE.Group();
      glScene.add(glPhoneGroup);

      let targetRotY = restAngle;
      let targetRotX = 0.04;
      let currentRotY = targetRotY;
      let currentRotX = targetRotX;

      const renderFrame = () => {
        glPhoneGroup.rotation.set(currentRotX, currentRotY, 0);
        cssPhoneGroup.rotation.copy(glPhoneGroup.rotation);
        glRenderer.render(glScene, camera);
        cssRenderer.render(cssScene, camera);
      };

      // On-demand RAF loop: ONLY runs while mouse rotation is easing AND phone is visible, then sleeps at 0% GPU!
      const animateOnDemand = () => {
        rafId = 0;
        if (isDisposed || document.hidden || !isNearViewportRef.current) return;

        const dy = targetRotY - currentRotY;
        const dx = targetRotX - currentRotX;
        currentRotY += dy * 0.085;
        currentRotX += dx * 0.085;

        renderFrame();

        if (Math.abs(dy) > 0.0008 || Math.abs(dx) > 0.0008) {
          rafId = window.requestAnimationFrame(animateOnDemand);
        }
      };

      const scheduleRender = () => {
        if (!rafId && !isDisposed && !document.hidden && isNearViewportRef.current) {
          rafId = window.requestAnimationFrame(animateOnDemand);
        }
      };

      if (!cachedModelPromise) {
        cachedModelPromise = new Promise((resolve, reject) => {
          const loader = new GLTFLoader();
          loader.load(
            "/models/apple_iphone_18_pro_black.glb",
            (gltf) => {
              const base = gltf.scene;
              base.scale.setScalar(1000);
              base.position.set(0, -74.99, 0);
              base.traverse((obj) => {
                const mesh = obj as ThreeTypes.Mesh;
                if (mesh.isMesh && mesh.material) {
                  const mats = Array.isArray(mesh.material)
                    ? mesh.material
                    : [mesh.material];
                  mats.forEach((mat) => {
                    if ("envMapIntensity" in mat) {
                      (mat as ThreeTypes.MeshStandardMaterial).envMapIntensity = 1.4;
                    }
                  });
                }
              });
              resolve(base);
            },
            undefined,
            (err) => {
              cachedModelPromise = null;
              reject(err);
            }
          );
        });
      }

      cachedModelPromise
        .then((baseModel) => {
          if (isDisposed) return;
          glPhoneGroup.add(baseModel.clone(true));
          setModelReady(true);
          renderFrame();
        })
        .catch(() => {
          if (!isDisposed) setUseLightweight(true);
        });

      const handleMouseMove = (e: MouseEvent) => {
        if (!isNearViewportRef.current) return;
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        targetRotY = nx * 0.36;
        targetRotX = ny * 0.18;
        scheduleRender();
      };

      const handleMouseLeave = () => {
        targetRotY = restAngle;
        targetRotX = 0.04;
        scheduleRender();
      };

      const handleResize = () => {
        if (!container || isDisposed) return;
        const w = container.clientWidth || 380;
        const h = container.clientHeight || 560;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        glRenderer.setSize(w, h);
        cssRenderer.setSize(w, h);
        renderFrame();
      };

      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);
      window.addEventListener("mousemove", handleMouseMove, { passive: true });
      document.addEventListener("mouseleave", handleMouseLeave);

      cleanupFn = () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        window.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseleave", handleMouseLeave);
        envRT.dispose();
        glRenderer.dispose();
        if (glRenderer.domElement.parentNode === container) {
          container.removeChild(glRenderer.domElement);
        }
        if (cssRenderer.domElement.parentNode === container) {
          container.removeChild(cssRenderer.domElement);
        }
        setPortalEl(null);
      };
    };

    init3D();

    return () => {
      isDisposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (cleanupFn) cleanupFn();
    };
  }, [useLightweight, restAngle]);

  return (
    <div ref={wrapperRef} className="relative w-full flex flex-col items-center justify-center">
      <style>{`
        @keyframes kpPhoneFloat {
          0%, 100% { transform: translate3d(0, 0px, 0); }
          50% { transform: translate3d(0, -8px, 0); }
        }
        .kp-phone-float-wrap {
          animation: kpPhoneFloat 5.5s ease-in-out infinite;
        }
        .kp-phone-float-wrap:not(.kp-visible) {
          animation-play-state: paused;
        }
      `}</style>

      {useLightweight ? (
        <div className={`kp-phone-float-wrap w-full flex justify-center ${isNearViewport ? "kp-visible" : ""}`}>
          <LightweightPhoneFrame restAngle={restAngle}>
            {children}
          </LightweightPhoneFrame>
        </div>
      ) : (
        <>
          <div className={`kp-phone-float-wrap w-full flex justify-center ${isNearViewport ? "kp-visible" : ""}`}>
            <div
              ref={stageRef}
              className={`relative w-full max-w-[360px] sm:max-w-[400px] lg:max-w-[430px] h-[490px] sm:h-[540px] lg:h-[570px] transition-opacity duration-300 ${
                modelReady ? "opacity-100" : "opacity-0"
              }`}
            />
          </div>

          <div
            aria-hidden="true"
            className={`-mt-4 w-44 h-4 rounded-full bg-sky-900/25 blur-md pointer-events-none transition-opacity duration-300 ${
              modelReady ? "opacity-100" : "opacity-0"
            }`}
          />

          {portalEl &&
            createPortal(<PhoneScreenContent>{children}</PhoneScreenContent>, portalEl)}
        </>
      )}
    </div>
  );
}
