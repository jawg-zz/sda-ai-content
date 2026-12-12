import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/office-guard";
import { readDB } from "@/lib/store";

export async function GET(req: NextRequest) {
  const user = requireAuth(req);
  if (user instanceof NextResponse) return user;
  const db = readDB();
  return NextResponse.json({
    members: db.members, stewardship: db.stewardship, ssClasses: db.ssClasses, quarterly: db.quarterly,
  });
}
