import "server-only";
import { generateVAPIDKeys, sendNotification, setVapidDetails } from "web-push";
import { mutateDB, readDB } from "./store";
import type { PushSubscriptionRecord, VapidKeys } from "./office-types";

// Server-side Web Push (VAPID). Uses the `web-push` library for the VAPID
// signing + RFC 8291 AES128GCM payload encryption — hand-rolling that crypto
// would be error-prone and unauditable.
//
// Key persistence across deploys/restarts, in priority order:
//  1. Env: VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY (+ optional VAPID_SUBJECT).
//  2. Generated on first use and stored in the DATA_DIR JSON store
//     (db.vapidKeys), so restarts keep the same keypair and existing
//     browser subscriptions stay valid. Set env vars in Dokploy to manage
//     keys externally instead.

export interface VapidConfig extends VapidKeys {
  subject: string;
}

const DEFAULT_SUBJECT = "mailto:office@sda.local";

function validKeys(k: { publicKey?: unknown; privateKey?: unknown } | null | undefined): VapidKeys | null {
  if (!k || typeof k.publicKey !== "string" || !k.publicKey || typeof k.privateKey !== "string" || !k.privateKey) return null;
  return { publicKey: k.publicKey, privateKey: k.privateKey };
}

export function getVapidConfig(): VapidConfig {
  const subject = (process.env.VAPID_SUBJECT || "").trim() || DEFAULT_SUBJECT;
  const envPub = (process.env.VAPID_PUBLIC_KEY || "").trim();
  const envPriv = (process.env.VAPID_PRIVATE_KEY || "").trim();
  if (envPub && envPriv) return { publicKey: envPub, privateKey: envPriv, subject };
  if (envPub || envPriv) {
    console.warn("[push] Only one of VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY is set — falling back to stored/generated keys. Set both or neither.");
  }
  const stored = validKeys(readDB().vapidKeys);
  if (stored) return { ...stored, subject };
  const generated = generateVAPIDKeys();
  const keys = { publicKey: generated.publicKey, privateKey: generated.privateKey };
  mutateDB((db) => { db.vapidKeys = keys; });
  console.warn("[push] Generated new VAPID keypair and stored it in DATA_DIR. Set VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY env vars to manage keys externally.");
  return { ...keys, subject };
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  icon?: string;
}

export interface SendResult {
  total: number;
  sent: number;
  failed: number;
  pruned: number;
}

/**
 * Sends a payload to every stored subscription. Endpoints answering 404/410
 * (subscription gone / expired) are pruned from the store; any other failure
 * is counted and left in place. Never throws for a single bad endpoint.
 */
export async function sendPushNotifications(payload: PushPayload): Promise<SendResult> {
  const { publicKey, privateKey, subject } = getVapidConfig();
  setVapidDetails(subject, publicKey, privateKey);
  const snapshot: PushSubscriptionRecord[] = readDB().pushSubscriptions.map((s) => ({ ...s }));
  const prunedEndpoints = new Set<string>();
  let sent = 0;
  let failed = 0;

  for (const sub of snapshot) {
    try {
      await sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(payload),
      );
      sent += 1;
    } catch (err) {
      failed += 1;
      const status = (err as { statusCode?: number })?.statusCode;
      if (status === 404 || status === 410) prunedEndpoints.add(sub.endpoint);
      else console.warn(`[push] send failed (${status ?? "network/other"}): ${sub.endpoint.slice(0, 60)}…`);
    }
  }

  if (prunedEndpoints.size > 0) {
    mutateDB((db) => {
      db.pushSubscriptions = db.pushSubscriptions.filter((s) => !prunedEndpoints.has(s.endpoint));
    });
  }

  return { total: snapshot.length, sent, failed, pruned: prunedEndpoints.size };
}
