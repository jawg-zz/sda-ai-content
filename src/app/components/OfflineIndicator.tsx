"use client";

import { useEffect, useState } from "react";

/**
 * Small connectivity pill. Renders nothing while online (zero clutter in the
 * header/tools); appears only when the browser reports offline, noting that
 * hymnal/Bible content may be served from cache and office writes need a
 * connection. Mounted globally in the root layout so it covers the home
 * page (hymnal/presenter/Bible tools) and /presenter-remote alike.
 */
export default function OfflineIndicator() {
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    setOnline(navigator.onLine);
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  if (online !== false) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-indicator"
      style={{
        position: "fixed",
        right: 12,
        bottom: 12,
        zIndex: 9999,
        maxWidth: "min(92vw, 340px)",
        padding: "8px 14px",
        borderRadius: 999,
        background: "#163b2b",
        color: "#f7f2e7",
        border: "1px solid #b08a2e",
        boxShadow: "0 6px 20px rgba(22,59,43,0.35)",
        fontSize: 13,
        lineHeight: 1.35,
      }}
    >
      📴 Offline — hymnal, presenter &amp; Bible use saved pages. Church Office &amp; AI need a connection.
    </div>
  );
}
