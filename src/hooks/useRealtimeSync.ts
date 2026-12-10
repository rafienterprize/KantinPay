"use client";

import { useEffect, useRef } from "react";

type SyncListener = () => void;

const listeners = new Set<SyncListener>();
let lastKnownVersion: string | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let inFlight = false;

async function checkVersionAndNotify() {
  if (typeof document === "undefined" || document.hidden || inFlight) return;
  inFlight = true;
  try {
    const res = await fetch("/api/realtime/version", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    const nextVersion = typeof data?.version === "string" ? data.version : null;
    if (!nextVersion) return;

    if (lastKnownVersion === null) {
      lastKnownVersion = nextVersion;
      return;
    }

    if (nextVersion !== lastKnownVersion) {
      lastKnownVersion = nextVersion;
      listeners.forEach((fn) => {
        try {
          fn();
        } catch {
          // ignore individual subscriber errors
        }
      });
    }
  } catch {
    // ignore transient network errors
  } finally {
    inFlight = false;
  }
}

function handleVisibilityOrFocus() {
  if (typeof document !== "undefined" && !document.hidden) {
    checkVersionAndNotify();
  }
}

function startPollerIfNeeded() {
  if (pollTimer !== null || typeof window === "undefined") return;
  checkVersionAndNotify();
  pollTimer = setInterval(checkVersionAndNotify, 3000);
  window.addEventListener("focus", handleVisibilityOrFocus);
  window.addEventListener("online", handleVisibilityOrFocus);
  document.addEventListener("visibilitychange", handleVisibilityOrFocus);
}

function stopPollerIfUnused() {
  if (listeners.size > 0 || pollTimer === null || typeof window === "undefined") return;
  clearInterval(pollTimer);
  pollTimer = null;
  window.removeEventListener("focus", handleVisibilityOrFocus);
  window.removeEventListener("online", handleVisibilityOrFocus);
  document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
}

/**
 * Subscribes a dashboard component or layout to real-time Neon Postgres state updates.
 * Uses a single shared 3s lightweight version check per browser tab (0 requests when tab is hidden),
 * and immediately invokes `onUpdate` across all mounted widgets the instant database data changes.
 */
export function useRealtimeSync(onUpdate: () => void, enabled = true) {
  const callbackRef = useRef(onUpdate);
  callbackRef.current = onUpdate;

  useEffect(() => {
    if (!enabled) return;
    const listener: SyncListener = () => {
      callbackRef.current();
    };
    listeners.add(listener);
    startPollerIfNeeded();

    return () => {
      listeners.delete(listener);
      stopPollerIfUnused();
    };
  }, [enabled]);
}
