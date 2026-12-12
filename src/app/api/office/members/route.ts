import { NextRequest, NextResponse } from "next/server";
import { requirePerm, str } from "@/lib/office-guard";
import { mutateDB } from "@/lib/store";
import type { Member } from "@/lib/office-types";

const STATUSES = ["Active", "Transferred", "Candidate"];

export async function POST(req: NextRequest) {
  const gate = requirePerm(req, "members");
  if (gate instanceof NextResponse) return gate;
  let body: { member?: Partial<Member> };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const m = body.member || {};
  if (!str(m.fullName)) return NextResponse.json({ error: "fullName is required" }, { status: 400 });
  const member: Member = {
    id: str(m.id) || `mem-${Date.now()}`,
    membershipId: str(m.membershipId) || `ACMS-KE-${Math.floor(10000 + Math.random() * 90000)}`,
    fullName: str(m.fullName),
    phone: str(m.phone), email: str(m.email),
    baptismDate: str(m.baptismDate) || new Date().toISOString().split("T")[0],
    status: (STATUSES.includes(String(m.status)) ? m.status : "Active") as Member["status"],
    district: str(m.district) || "Nairobi Central",
    ssUnit: str(m.ssUnit) || "Adult Class 1",
  };
  const members = mutateDB((db) => {
    const i = db.members.findIndex((x) => x.id === member.id);
    if (i >= 0) db.members[i] = member; else db.members.unshift(member);
    return db.members;
  });
  return NextResponse.json({ member, members });
}

export async function DELETE(req: NextRequest) {
  const gate = requirePerm(req, "members");
  if (gate instanceof NextResponse) return gate;
  const id = req.nextUrl.searchParams.get("id") || "";
  const members = mutateDB((db) => { db.members = db.members.filter((x) => x.id !== id); return db.members; });
  return NextResponse.json({ members });
}
