"use client";

import { useState, useEffect } from "react";

export interface PublicCanteenSummary {
  id: string;
  name: string;
  ownerName: string;
  category: string;
  isOpenNow: boolean;
}

export function usePublicCanteenStats(initialCount = 0) {
  const [canteenCount, setCanteenCount] = useState<number>(initialCount);
  const [canteens, setCanteens] = useState<PublicCanteenSummary[]>([]);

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

  return { canteenCount, canteens };
}

export function useCanteenCount(initialCount = 0): number {
  const { canteenCount } = usePublicCanteenStats(initialCount);
  return canteenCount;
}
