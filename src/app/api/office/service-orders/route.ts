import { NextRequest, NextResponse } from "next/server";
import { requireAuth, requirePerm } from "@/lib/office-guard";
import { mutateDB, readDB } from "@/lib/store";
import { newServiceOrder, sanitizeServiceOrderInput } from "@/lib/service-orders";

// Service run-sheets. Any signed-in role may read (incl. treasurer/member);
// writes require the `serviceOrders` permission (admin/pastor/clerk/elder).

export async function GET(req: NextRequest) {
  const user = requireAuth(req);
  if (user instanceof NextResponse) return user;
  const orders = [...readDB().serviceOrders].sort((a, b) => b.sabbathDate.localeCompare(a.sabbathDate));
  return NextResponse.json({ serviceOrders: orders });
}

export async function POST(req: NextRequest) {
  const gate = requirePerm(req, "serviceOrders");
  if (gate instanceof NextResponse) return gate;
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const input = sanitizeServiceOrderInput(body);
  if ("error" in input) return NextResponse.json({ error: input.error }, { status: 400 });
  const order = mutateDB((db) => {
    const created = newServiceOrder(input);
    db.serviceOrders.push(created);
    return created;
  });
  return NextResponse.json({ serviceOrder: order }, { status: 201 });
}
