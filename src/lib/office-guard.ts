import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { can, getSessionUser, type Permission, type SessionUser } from "./auth";

export function requireAuth(req: NextRequest): SessionUser | NextResponse {
  const user = getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized — please log in to the Church Office." }, { status: 401 });
  return user;
}

export function requirePerm(req: NextRequest, perm: Permission): SessionUser | NextResponse {
  const user = requireAuth(req);
  if (user instanceof NextResponse) return user;
  if (!can(user, perm)) {
    return NextResponse.json({ error: `Role '${user.role}' may not write this data (requires: ${perm}).` }, { status: 403 });
  }
  return user;
}

export const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const num = (v: unknown) => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
