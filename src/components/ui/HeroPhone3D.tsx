"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  CSS3DRenderer,
  CSS3DObject,
} from "three/examples/jsm/renderers/CSS3DRenderer.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

interface HeroPhone3DProps {
  children: React.ReactNode;
  /** Subtle default Y-axis resting angle in radians (negative tilts left, positive tilts right) */
  restAngle?: number;
}

// Screen pixel dimensions matching Front_Screen aspect ratio (66.72mm x 144.82mm)
const SCREEN_PX_W = 276;
const SCREEN_PX_H = 599;
// Slightly inset (~0.4mm) so the UI tucks cleanly inside the iPhone 18 Pro bezel
const SCREEN_MM_W = 66.2;
const SCREEN_MM_H = 144.2;

// Module-level singleton cache so the 4.1MB GLB is fetched & parsed only ONCE for all phones on the page
let cachedModelPromise: Promise<THREE.Group> | null = null;

function loadIphoneModel(): Promise<THREE.Group> {
  if (!cachedModelPromise) {
    cachedModelPromise = new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      loader.load(
        "/models/apple_iphone_18_pro_black.glb",
        (gltf) => {
          const base = gltf.scene;
          // Convert meters -> millimeters (1 world unit = 1 mm)
          base.scale.setScalar(1000);
          // Center vertically using exact Front_Screen center (y = 0.07499m)
          base.position.set(0, -74.99, 0);

          // Enhance black titanium / side panel studio reflections
          base.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              const mats = Array.isArray(mesh.material)
                ? mesh.material
                : [mesh.material];
              mats.forEach((mat) => {
                if ("envMapIntensity" in mat) {
                  (mat as THREE.MeshStandardMaterial).envMapIntensity = 1.4;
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
  return cachedModelPromise;
}

export function HeroPhone3D({
  children,
  restAngle = -0.14,
}: HeroPhone3DProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [portalEl, setPortalEl] = useState<HTMLDivElement | null>(null);
  const [modelReady, setModelReady] = useState(false);

  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    let isDisposed = false;
    let isVisible = true;
    let rafId = 0;

    const width = container.clientWidth || 380;
    const height = container.clientHeight || 560;

    // Shared camera so WebGL 3D phone and CSS3D React screen stay 100% locked
    const camera = new THREE.PerspectiveCamera(28, width / height, 10, 2000);
    camera.position.set(0, 0, 365);

    // 1. WebGL Scene & Renderer (for the real 3D iPhone 18 Pro GLB)
    const glScene = new THREE.Scene();
    const glRenderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    glRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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

    // Studio environment reflections for metallic titanium rails & glass
    const pmremGenerator = new THREE.PMREMGenerator(glRenderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    glScene.environment = envRT.texture;
    pmremGenerator.dispose();

    // Soft studio lighting + subtle KantinPay sky-blue rim light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    glScene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(160, 220, 260);
    glScene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x5cc0f7, 0.9);
    rimLight.position.set(-180, 90, 120);
    glScene.add(rimLight);

    const backFillLight = new THREE.DirectionalLight(0xd6efff, 0.7);
    backFillLight.position.set(0, -140, 180);
    glScene.add(backFillLight);

    // 2. CSS3D Scene & Renderer (for the crisp, unchanged KantinPay React UI screen)
    const cssScene = new THREE.Scene();
    const cssRenderer = new CSS3DRenderer();
    cssRenderer.setSize(width, height);
    cssRenderer.domElement.style.position = "absolute";
    cssRenderer.domElement.style.inset = "0";
    cssRenderer.domElement.style.width = "100%";
    cssRenderer.domElement.style.height = "100%";
    cssRenderer.domElement.style.pointerEvents = "none";
    container.appendChild(cssRenderer.domElement);

    // Portal DOM element owned by CSS3DObject (safe for React 19 createPortal)
    const screenDiv = document.createElement("div");
    screenDiv.style.width = `${SCREEN_PX_W}px`;
    screenDiv.style.height = `${SCREEN_PX_H}px`;
    screenDiv.style.borderRadius = "36px";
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
    // Front_Screen sits at z = 4.32mm; place screen at 4.46mm for clean front clearance
    cssScreenObj.position.set(0, 0, 4.46);

    const cssPhoneGroup = new THREE.Group();
    cssPhoneGroup.add(cssScreenObj);
    cssScene.add(cssPhoneGroup);

    // 3. Clone cached 3D Apple iPhone 18 Pro GLB
    const glPhoneGroup = new THREE.Group();
    glScene.add(glPhoneGroup);

    loadIphoneModel()
      .then((baseModel) => {
        if (isDisposed) return;
        const cloned = baseModel.clone(true);
        glPhoneGroup.add(cloned);
        setModelReady(true);
        // Render one immediate frame so it's ready before scroll into view
        glRenderer.render(glScene, camera);
        cssRenderer.render(cssScene, camera);
      })
      .catch((err) => {
        if (process.env.NODE_ENV === "development") {
          console.error("Failed to load iPhone 18 Pro GLB:", err);
        }
      });

    // 4. Cursor & Touch Tracking + Smooth 60fps Floating Loop (paused when off-screen)
    let targetRotY = restAngle;
    let targetRotX = 0.04;
    let currentRotY = targetRotY;
    let currentRotX = targetRotX;
    const startTime = performance.now();

    const handleMouseMove = (e: MouseEvent) => {
      if (!isVisible) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2; // -1 .. 1
      const ny = (e.clientY / window.innerHeight - 0.5) * 2; // -1 .. 1
      targetRotY = nx * 0.42; // ~ ±24 deg
      targetRotX = ny * 0.22; // ~ ±12.5 deg
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isVisible) return;
      if (e.touches.length > 0) {
        const t = e.touches[0];
        const nx = (t.clientX / window.innerWidth - 0.5) * 2;
        const ny = (t.clientY / window.innerHeight - 0.5) * 2;
        targetRotY = nx * 0.3;
        targetRotX = ny * 0.16;
      }
    };

    const handleMouseLeave = () => {
      targetRotY = restAngle;
      targetRotX = 0.04;
    };

    const handleResize = () => {
      if (!container || isDisposed) return;
      const w = container.clientWidth || 380;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      glRenderer.setSize(w, h);
      cssRenderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: "250px 0px" }
    );
    intersectionObserver.observe(container);

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);

    const animate = (now: number) => {
      if (isDisposed) return;

      if (isVisible) {
        const elapsed = (now - startTime) / 1000;

        currentRotY += (targetRotY - currentRotY) * 0.07;
        currentRotX += (targetRotX - currentRotX) * 0.07;

        const floatY = Math.sin(elapsed * 1.6) * 3.5;
        const swayZ = Math.sin(elapsed * 1.1) * 0.015;

        glPhoneGroup.position.set(0, floatY, 0);
        glPhoneGroup.rotation.set(currentRotX, currentRotY, swayZ);

        cssPhoneGroup.position.copy(glPhoneGroup.position);
        cssPhoneGroup.rotation.copy(glPhoneGroup.rotation);

        glRenderer.render(glScene, camera);
        cssRenderer.render(cssScene, camera);
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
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
  }, [restAngle]);

  return (
    <div className="relative w-full flex flex-col items-center justify-center">
      {/* 3D WebGL + CSS3D Stage */}
      <div
        ref={stageRef}
        className={`relative w-full max-w-[360px] sm:max-w-[400px] lg:max-w-[430px] h-[490px] sm:h-[540px] lg:h-[570px] transition-opacity duration-500 ${
          modelReady ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Soft ground shadow beneath the floating 3D iPhone */}
      <div
        aria-hidden="true"
        className={`-mt-4 w-44 h-4 rounded-full bg-sky-900/25 blur-md pointer-events-none transition-opacity duration-500 ${
          modelReady ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Portal: Unchanged KantinPay UI Screen mounted directly onto the 3D iPhone 18 Pro Front_Screen */}
      {portalEl &&
        createPortal(
          <div className="w-full h-full flex flex-col bg-[#F8FAFC] overflow-hidden select-none">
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
            <div className="flex-1 flex flex-col overflow-hidden">
              {children}
            </div>
          </div>,
          portalEl
        )}
    </div>
  );
}
