"use client";

import React, { useState, useRef, useEffect } from "react";
import { Clock, ChevronDown } from "lucide-react";

interface TimePickerProps {
  label?: string;
  value: string; // "HH:MM"
  onChange: (val: string) => void;
  disabled?: boolean;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];

export function TimePicker({
  label,
  value,
  onChange,
  disabled = false,
}: TimePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [rawH, rawM] = (value || "06:30").split(":");
  const currentHour = HOURS.includes(rawH) ? rawH : "06";
  const currentMinute = rawM && rawM.length === 2 ? rawM : "30";

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const handleSelect = (h: string, m: string) => {
    onChange(`${h}:${m}`);
  };

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label className="text-[11px] font-heading font-semibold text-slate-500 uppercase tracking-wider block mb-1">
          {label}
        </label>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`w-full h-10 px-3 rounded-xl border text-xs font-heading font-semibold flex items-center justify-between gap-2 transition cursor-pointer disabled:opacity-60 ${
          open
            ? "bg-white border-[#5CC0F7] ring-2 ring-[#5CC0F7]/20 text-slate-900"
            : "bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-300"
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[#0284c7]" />
          <span>
            {currentHour}:{currentMinute}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
            open ? "rotate-180 text-[#0284c7]" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 z-50 w-52 rounded-2xl bg-white border border-slate-200 shadow-xl p-3 animate-in fade-in zoom-in-95 duration-150">
          <div className="grid grid-cols-2 gap-2">
            {/* Hours column */}
            <div>
              <span className="text-[10px] font-heading font-bold text-slate-400 uppercase tracking-wider block text-center mb-1.5">
                Jam
              </span>
              <div className="h-44 overflow-y-auto no-scrollbar space-y-1 pr-0.5">
                {HOURS.map((h) => {
                  const active = h === currentHour;
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => handleSelect(h, currentMinute)}
                      className={`w-full py-1.5 rounded-xl text-xs font-heading font-semibold transition cursor-pointer ${
                        active
                          ? "bg-[#5CC0F7] text-white shadow-2xs"
                          : "text-slate-700 hover:bg-[#D6EFFF]/60 hover:text-[#0284c7]"
                      }`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Minutes column */}
            <div>
              <span className="text-[10px] font-heading font-bold text-slate-400 uppercase tracking-wider block text-center mb-1.5">
                Menit
              </span>
              <div className="h-44 overflow-y-auto no-scrollbar space-y-1 pl-0.5">
                {MINUTES.map((m) => {
                  const active = m === currentMinute;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        handleSelect(currentHour, m);
                        setOpen(false);
                      }}
                      className={`w-full py-1.5 rounded-xl text-xs font-heading font-semibold transition cursor-pointer ${
                        active
                          ? "bg-[#5CC0F7] text-white shadow-2xs"
                          : "text-slate-700 hover:bg-[#D6EFFF]/60 hover:text-[#0284c7]"
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] font-heading font-semibold text-slate-500">
              {currentHour}:{currentMinute} WIB
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-2.5 py-1 rounded-lg bg-[#D6EFFF] text-[#0284c7] text-[11px] font-heading font-bold hover:bg-[#5CC0F7] hover:text-white transition cursor-pointer"
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
