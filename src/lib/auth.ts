import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { WRITE_PERMISSIONS, type OfficeUser, type Role } from "./office-types";

export const COOKIE_NAME = "sda_office_session";
const MAX_AGE_S = 60 * 60 * 12; // 12h

function secret(): string {
  const s = process.env.CHURCH_SESSION_SECRET || "";
  if (!s) {
    console.warn("[church-office] WARNING: CHURCH_SESSION_SECRET unset — using DEV-ONLY fallback secret. Set it in Dokploy.");
    return "dev-only-change-me-in-production";
  }
  return s;
}

// --- Passwords: scrypt, stored as "saltHex:hashHex" ---
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = (stored || "").split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

// --- Session token: base64url(payload).base64url(HMAC-SHA256) ---
export interface SessionUser {
  id: string; email: string; name: string; role: Role; bootstrapDevFallback: boolean;
}

function signToken(payload: SessionUser): string {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + MAX_AGE_S * 1000 })).toString("base64url");
  const sig = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyToken(token: string): SessionUser | null {
  const [body, sig] = (token || "").split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", secret()).update(body).digest("base64url");
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!p.exp || p.exp < Date.now() || !p.id || !p.role) return null;
    return { id: p.id, email: p.email, name: p.name, role: p.role, bootstrapDevFallback: !!p.bootstrapDevFallback };
  } catch { return null; }
}

export function sessionCookie(user: OfficeUser): string {
  const token = signToken({
    id: user.id, email: user.email, name: user.name, role: user.role,
    bootstrapDevFallback: !!user.bootstrapDevFallback,
  });
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${MAX_AGE_S}${secure}`;
}

export function clearCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`;
}

export function getSessionUser(req: NextRequest): SessionUser | null {
  const cookie = req.cookies.get(COOKIE_NAME)?.value || "";
  return cookie ? verifyToken(cookie) : null;
}

export type Permission = keyof (typeof WRITE_PERMISSIONS)[Role];

export function can(user: SessionUser | null, perm: Permission): boolean {
  return !!user && WRITE_PERMISSIONS[user.role]?.[perm] === true;
}

export function publicUser(u: OfficeUser | SessionUser) {
  return { id: u.id, email: u.email, name: u.name, role: u.role, bootstrapDevFallback: !!(u as OfficeUser).bootstrapDevFallback };
}
