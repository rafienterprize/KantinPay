"use client";

import { useState, useEffect } from "react";

export interface PublicCanteenSummary {
  id: string;
  name: string;
  ownerName: string;
  category: string;
  dailyCount: number;
  dailyTotal: number;
}

export function usePublicCanteenStats(initialCount = 0) {
  const [canteenCount, setCanteenCount] = useState<number>(initialCount);
  const [canteens, setCanteens] = useState<PublicCanteenSummary[]>([]);
  const [totalOmset, setTotalOmset] = useState<number>(0);

  useEffect(() => {
    let active = true;

    const fetchStats = async () => {
      try {
        const res = await fetch("/api/public/stats", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (active) {
            if (typeof data.canteenCount === "number" && data.canteenCount >= 0) {
              setCanteenCount(data.canteenCount);
            }
            if (Array.isArray(data.canteens)) {
              setCanteens(data.canteens);
            }
            if (typeof data.totalOmset === "number") {
              setTotalOmset(data.totalOmset);
            }
          }
        }
      } catch {
        // Keep current stats
      }
    };

    fetchStats();
    return () => {
      active = false;
    };
  }, []);

  return { canteenCount, canteens, totalOmset };
}

export function useCanteenCount(initialCount = 0): number {
  const { canteenCount } = usePublicCanteenStats(initialCount);
  return canteenCount;
}
