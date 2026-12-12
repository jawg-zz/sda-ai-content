"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Header "Enable notifications" toggle for Web Push announcements.
 * - Renders nothing on browsers without push support (older browsers,
 *   non-installed iOS Safari, insecure contexts).
 * - Denied/default permission is handled quietly: a short inline note,
 *   no thrown errors, no modals.
 * - Subscribing posts the browser subscription to /api/push/subscribe
 *   (anonymous announcements; if the user is signed in to Church Office the
 *   server associates their email automatically via the session cookie).
 */

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(new ArrayBuffer(rawData.length));
  for (let i = 0; i < rawData.length; i++) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

function pushSupported(): boolean {
  return (
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "pushManager" in window.ServiceWorkerRegistration.prototype
  );
}

export default function NotificationButton() {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!pushSupported()) {
      setSupported(false);
      return;
    }
    setSupported(true);
    let cancelled = false;
    (async () => {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const existing = await reg?.pushManager.getSubscription();
        if (!cancelled) setSubscribed(!!existing);
      } catch {
        /* unsupported/broken registration — button stays in default state */
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const toggle = useCallback(async () => {
    if (busy || supported !== true) return;
    setBusy(true);
    setNote("");
    try {
      const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.ready);
      const existing = await reg.pushManager.getSubscription();

      if (existing) {
        // Unsubscribe path: remove server-side first (best effort), then locally.
        const endpoint = existing.endpoint;
        await existing.unsubscribe().catch(() => undefined);
        await fetch("/api/push/unsubscribe", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint }),
        }).catch(() => undefined);
        setSubscribed(false);
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setNote(permission === "denied" ? "Notifications blocked in browser settings" : "Permission dismissed");
        return;
      }

      const keyRes = await fetch("/api/push/vapid-public-key", { credentials: "same-origin" });
      if (!keyRes.ok) throw new Error("Could not load push key");
      const { publicKey } = (await keyRes.json()) as { publicKey: string };

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON(), label: "web" }),
      });
      if (!res.ok) throw new Error("Subscription was not saved");
      setSubscribed(true);
    } catch {
      setNote("Could not enable notifications on this device");
    } finally {
      setBusy(false);
    }
  }, [busy, supported]);

  if (supported === false) return null;

  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <button
        type="button"
        className="header-btn-simple"
        onClick={toggle}
        disabled={busy || supported === null}
        aria-pressed={subscribed}
        title={subscribed ? "Disable church notifications on this device" : "Enable church announcements on this device"}
      >
        {subscribed ? "🔔 On" : "🔔 Notifications"}
      </button>
      {note && (
        <span role="status" style={{ fontSize: 11, opacity: 0.85, maxWidth: 180 }}>
          {note}
        </span>
      )}
    </span>
  );
}
