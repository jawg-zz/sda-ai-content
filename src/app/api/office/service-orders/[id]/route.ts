import { NextRequest, NextResponse } from "next/server";
import { requireAuth, requirePerm } from "@/lib/office-guard";
import { mutateDB, readDB } from "@/lib/store";
import { sanitizeServiceOrderInput } from "@/lib/service-orders";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const user = requireAuth(req);
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  const order = readDB().serviceOrders.find((o) => o.id === id);
  if (!order) return NextResponse.json({ error: "Service order not found" }, { status: 404 });
  return NextResponse.json({ serviceOrder: order });
}

export async function PUT(req: NextRequest, { params }: Ctx) {
  const gate = requirePerm(req, "serviceOrders");
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const input = sanitizeServiceOrderInput(body);
  if ("error" in input) return NextResponse.json({ error: input.error }, { status: 400 });
  const updated = mutateDB((db) => {
    const order = db.serviceOrders.find((o) => o.id === id);
    if (!order) return null;
    order.title = input.title;
    order.sabbathDate = input.sabbathDate;
    order.items = input.items;
    order.updatedAt = new Date().toISOString();
    return { ...order };
  });
  if (!updated) return NextResponse.json({ error: "Service order not found" }, { status: 404 });
  return NextResponse.json({ serviceOrder: updated });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const gate = requirePerm(req, "serviceOrders");
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;
  const removed = mutateDB((db) => {
    const before = db.serviceOrders.length;
    db.serviceOrders = db.serviceOrders.filter((o) => o.id !== id);
    return before - db.serviceOrders.length;
  });
  if (!removed) return NextResponse.json({ error: "Service order not found" }, { status: 404 });
  return NextResponse.json({ ok: true, removed });
}
