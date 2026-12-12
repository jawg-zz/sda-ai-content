import { NextRequest, NextResponse } from "next/server";
import { getRoom } from "@/lib/presenter";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const room = req.nextUrl.searchParams.get("room") || "";
  return NextResponse.json({ state: getRoom(room).state });
}
