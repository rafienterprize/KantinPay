"use client";

import React from "react";

interface LightweightPhoneProps {
  children: React.ReactNode;
}

/**
 * Pure CSS lightweight phone frame - NO WebGL, NO Three.js, NO animations
 * Completely static for maximum performance
 */
export function LightweightPhone({ children }: LightweightPhoneProps) {
  return (
    <div className="relative w-full flex flex-col items-center justify-center py-2">
      <div
        className="relative rounded-[44px] p-[9px] bg-gradient-to-b from-slate-700 via-slate-900 to-slate-800 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.3)] ring-1 ring-white/20"
        style={{
          width: `${276 + 18}px`,
          height: `${599 + 18}px`,
        }}
      >
        {/* Titanium side buttons */}
        <div className="absolute -left-[2.5px] top-28 w-[3px] h-9 rounded-l bg-slate-700" />
        <div className="absolute -left-[2.5px] top-40 w-[3px] h-11 rounded-l bg-slate-700" />
        <div className="absolute -right-[2.5px] top-36 w-[3px] h-14 rounded-r bg-slate-700" />

        <div className="w-full h-full rounded-[36px] overflow-hidden bg-[#F8FAFC] ring-1 ring-black/60">
          <div className="w-full h-full flex flex-col bg-[#F8FAFC]">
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

            {/* Content */}
            <div className="flex-1 flex flex-col overflow-hidden">{children}</div>
          </div>
        </div>
      </div>

      {/* Shadow */}
      <div
        aria-hidden="true"
        className="mt-4 w-44 h-4 rounded-full bg-sky-900/20 blur-md pointer-events-none"
      />
    </div>
  );
}
