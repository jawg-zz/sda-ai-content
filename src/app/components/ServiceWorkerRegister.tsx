"use client";

import { useEffect } from "react";

/**
 * Registers the hand-rolled service worker (served at /sw.js).
 * Production only: in dev the worker is skipped entirely so HMR/fast-refresh
 * and on-the-fly route changes are never served from cache.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    let cancelled = false;
    (async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        if (cancelled) return;
        // Promptly pick up a new worker after a deploy instead of waiting
        // for the browser's periodic update check. The new worker calls
        // skipWaiting() and cleans up versioned caches on activate.
        void registration.update().catch(() => undefined);
      } catch (err) {
        console.warn("Service worker registration failed:", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
