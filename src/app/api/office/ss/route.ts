import { NextRequest, NextResponse } from "next/server";
import { num, requirePerm, str } from "@/lib/office-guard";
import { mutateDB } from "@/lib/store";
import type { SabbathSchoolClass } from "@/lib/office-types";

export async function PUT(req: NextRequest) {
  const gate = requirePerm(req, "ss");
  if (gate instanceof NextResponse) return gate;
  let body: { classes?: SabbathSchoolClass[] };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!Array.isArray(body.classes)) return NextResponse.json({ error: "classes array required" }, { status: 400 });
  const classes: SabbathSchoolClass[] = body.classes.map((c) => ({
    id: str(c.id), name: str(c.name), category: c.category, targetAge: str(c.targetAge),
    teacher: str(c.teacher), attendanceCount: Math.floor(num(c.attendanceCount)),
    dailyStudyCount: Math.floor(num(c.dailyStudyCount)), offeringAmount: num(c.offeringAmount),
    notes: c.notes ? str(c.notes) : undefined,
  })).filter((c) => c.id && c.name);
  const saved = mutateDB((db) => { db.ssClasses = classes; return db.ssClasses; });
  return NextResponse.json({ ssClasses: saved });
}
