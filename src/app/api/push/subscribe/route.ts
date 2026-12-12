import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { str } from "@/lib/office-guard";
import { mutateDB } from "@/lib/store";

// Stores a Web Push subscription (dedupe by endpoint). Anonymous
// subscriptions are allowed (church announcements for all subscribers);
// if a Church Office session cookie is present the subscription is
// associated with that user's email.
export async function POST(req: NextRequest) {
  let body: { subscription?: unknown; label?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const sub = (body.subscription ?? {}) as { endpoint?: unknown; label?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  const endpoint = str(sub.endpoint, 2000);
  const p256dh = str(sub.keys?.p256dh, 2000);
  const auth = str(sub.keys?.auth, 500);
  if (!endpoint || !p256dh || !auth) {
    return NextResponse.json({ error: "subscription.endpoint and keys.p256dh/auth are required" }, { status: 400 });
  }
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:") throw new Error("not https");
  } catch {
    return NextResponse.json({ error: "subscription.endpoint must be an https URL" }, { status: 400 });
  }

  const label = str(body.label, 120) || str(sub.label, 120) || undefined;
  const email = getSessionUser(req)?.email;
  const now = new Date().toISOString();

  const total = mutateDB((db) => {
    const existing = db.pushSubscriptions.find((s) => s.endpoint === endpoint);
    if (existing) {
      existing.p256dh = p256dh;
      existing.auth = auth;
      if (label) existing.label = label;
      if (email) existing.email = email;
      existing.updatedAt = now;
    } else {
      db.pushSubscriptions.push({ endpoint, p256dh, auth, label, email, createdAt: now, updatedAt: now });
    }
    return db.pushSubscriptions.length;
  });

  return NextResponse.json({ ok: true, total }, { status: 201 });
}
