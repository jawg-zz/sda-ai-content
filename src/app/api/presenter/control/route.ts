import { NextRequest, NextResponse } from "next/server";
import { applyPatch, getRoom, type PresenterPatch } from "@/lib/presenter";

export const dynamic = "force-dynamic";

// Body: { room, hymnNumber?, verse?, blank?, scale?, presenting?, verseDelta?,
//         blankToggle?, queue? (PresenterQueue|null), queueIndex? (number),
//         slide? (PresenterSlide|null) }
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const roomCode = String(body.room || "");
  const room = getRoom(roomCode);
  const cur = room.state;
  const patch: PresenterPatch = {};
  if (typeof body.hymnNumber === "number") patch.hymnNumber = body.hymnNumber;
  if (typeof body.verse === "number") patch.verse = body.verse;
  if (typeof body.verseDelta === "number") patch.verse = cur.verse + body.verseDelta;
  if (typeof body.blank === "boolean") patch.blank = body.blank;
  if (body.blankToggle === true) patch.blank = !cur.blank;
  if (typeof body.scale === "number") patch.scale = body.scale;
  if (typeof body.scaleDelta === "number") patch.scale = cur.scale + body.scaleDelta;
  if (typeof body.presenting === "boolean") patch.presenting = body.presenting;
  if ("queue" in body) patch.queue = body.queue as PresenterPatch["queue"];
  if (typeof body.queueIndex === "number") patch.queueIndex = body.queueIndex;
  if ("slide" in body) patch.slide = body.slide as PresenterPatch["slide"];
  if ("countdown" in body) patch.countdown = body.countdown as PresenterPatch["countdown"];
  if ("alert" in body) patch.alert = body.alert as PresenterPatch["alert"];
  const state = applyPatch(roomCode, patch);
  return NextResponse.json({ state });
}
