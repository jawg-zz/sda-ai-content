import { NextResponse } from "next/server";
import { getVapidConfig } from "@/lib/push";

// The VAPID public key is public by design — browsers need it to subscribe.
// Unauthenticated; the private key never leaves the server.
export async function GET() {
  return NextResponse.json({ publicKey: getVapidConfig().publicKey });
}
