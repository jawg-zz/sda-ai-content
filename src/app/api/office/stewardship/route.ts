import { NextRequest, NextResponse } from "next/server";
import { num, requirePerm, str } from "@/lib/office-guard";
import { mutateDB } from "@/lib/store";
import type { StewardshipEntry } from "@/lib/office-types";

const METHODS = ["M-Pesa", "Cash", "Bank Transfer"];

export async function POST(req: NextRequest) {
  const gate = requirePerm(req, "stewardship");
  if (gate instanceof NextResponse) return gate;
  let body: { entry?: Partial<StewardshipEntry> };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const e = body.entry || {};
  if (!str(e.memberId)) return NextResponse.json({ error: "memberId is required" }, { status: 400 });
  const entry: StewardshipEntry = {
    id: str(e.id) || `t-${Date.now()}`,
    memberId: str(e.memberId),
    memberName: str(e.memberName) || "General Member",
    date: str(e.date) || new Date().toISOString().split("T")[0],
    tithe: num(e.tithe), combinedOffering: num(e.combinedOffering),
    localBudget: num(e.localBudget), campMeeting: num(e.campMeeting),
    paymentMethod: (METHODS.includes(String(e.paymentMethod)) ? e.paymentMethod : "M-Pesa") as StewardshipEntry["paymentMethod"],
    receiptNumber: str(e.receiptNumber) || `SDA-REC-${Math.floor(1000 + Math.random() * 9000)}`,
  };
  const stewardship = mutateDB((db) => {
    const i = db.stewardship.findIndex((x) => x.id === entry.id);
    if (i >= 0) db.stewardship[i] = entry; else db.stewardship.unshift(entry);
    return db.stewardship;
  });
  return NextResponse.json({ entry, stewardship });
}

export async function DELETE(req: NextRequest) {
  const gate = requirePerm(req, "stewardship");
  if (gate instanceof NextResponse) return gate;
  const id = req.nextUrl.searchParams.get("id") || "";
  const stewardship = mutateDB((db) => { db.stewardship = db.stewardship.filter((x) => x.id !== id); return db.stewardship; });
  return NextResponse.json({ stewardship });
}
