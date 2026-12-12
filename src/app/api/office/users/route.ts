import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { hashPassword, publicUser } from "@/lib/auth";
import { requirePerm, str } from "@/lib/office-guard";
import { mutateDB, readDB } from "@/lib/store";
import { ROLES, type Role } from "@/lib/office-types";

export async function GET(req: NextRequest) {
  const gate = requirePerm(req, "users");
  if (gate instanceof NextResponse) return gate;
  return NextResponse.json({ users: readDB().users.map(publicUser) });
}

export async function POST(req: NextRequest) {
  const gate = requirePerm(req, "users");
  if (gate instanceof NextResponse) return gate;
  let body: { email?: unknown; password?: unknown; name?: unknown; role?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const email = str(body.email).toLowerCase();
  const password = String(body.password || "");
  const role = (ROLES.includes(body.role as Role) ? body.role : "member") as Role;
  if (!email || !email.includes("@")) return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  if (readDB().users.some((u) => u.email === email)) return NextResponse.json({ error: "User already exists" }, { status: 409 });
  const user = mutateDB((db) => {
    const created = {
      id: randomUUID(), email, name: str(body.name) || email, role,
      passwordHash: hashPassword(password), createdAt: new Date().toISOString(),
    };
    db.users.push(created);
    return created;
  });
  return NextResponse.json({ user: publicUser(user) }, { status: 201 });
}
