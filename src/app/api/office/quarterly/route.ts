import { NextRequest, NextResponse } from "next/server";
import { num, requirePerm, str } from "@/lib/office-guard";
import { mutateDB } from "@/lib/store";
import type { QuarterlyReportData } from "@/lib/office-types";

export async function PUT(req: NextRequest) {
  const gate = requirePerm(req, "quarterly");
  if (gate instanceof NextResponse) return gate;
  let body: { quarterly?: QuarterlyReportData };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const q = body.quarterly;
  if (!q || typeof q !== "object") return NextResponse.json({ error: "quarterly object required" }, { status: 400 });
  const quarterly: QuarterlyReportData = {
    quarter: str(q.quarter) || "Q4 2026",
    year: Math.floor(num(q.year)) || 2026,
    startingMembership: Math.floor(num(q.startingMembership)),
    additionsBaptism: Math.floor(num(q.additionsBaptism)),
    additionsFaith: Math.floor(num(q.additionsFaith)),
    additionsLetter: Math.floor(num(q.additionsLetter)),
    deductionsDeath: Math.floor(num(q.deductionsDeath)),
    deductionsLetter: Math.floor(num(q.deductionsLetter)),
    deductionsMissing: Math.floor(num(q.deductionsMissing)),
    endingMembership: Math.floor(num(q.endingMembership)),
    reportedBy: str(q.reportedBy),
    preparedDate: str(q.preparedDate),
  };
  const saved = mutateDB((db) => { db.quarterly = quarterly; return db.quarterly; });
  return NextResponse.json({ quarterly: saved });
}
