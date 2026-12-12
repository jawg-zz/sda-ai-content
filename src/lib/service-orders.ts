import "server-only";
import { randomUUID } from "node:crypto";
import { str } from "./office-guard";
import type { ServiceOrder, ServiceOrderItem } from "./office-types";

// Validation/sanitization for service-order writes, shared by the
// collection and item routes. Returns an error string or the clean fields.

const KINDS: ServiceOrderItem["kind"][] = ["hymn", "scripture", "text", "countdown"];

export interface ServiceOrderInput {
  title: string;
  sabbathDate: string;
  items: ServiceOrderItem[];
}

export function sanitizeServiceOrderInput(body: unknown): ServiceOrderInput | { error: string } {
  if (!body || typeof body !== "object") return { error: "JSON object required" };
  const b = body as Record<string, unknown>;
  const title = str(b.title, 200);
  if (!title) return { error: "title is required" };
  const sabbathDate = str(b.sabbathDate, 30);
  if (!sabbathDate) return { error: "sabbathDate is required (YYYY-MM-DD)" };
  if (!Array.isArray(b.items)) return { error: "items array is required" };
  if (b.items.length > 200) return { error: "items array too large (max 200)" };

  const items: ServiceOrderItem[] = [];
  for (const raw of b.items) {
    if (!raw || typeof raw !== "object") return { error: "each item must be an object" };
    const r = raw as Record<string, unknown>;
    const kind = KINDS.includes(r.kind as ServiceOrderItem["kind"]) ? (r.kind as ServiceOrderItem["kind"]) : null;
    if (!kind) return { error: "item kind must be hymn, scripture, text or countdown" };
    const itemTitle = str(r.title, 300);
    if (!itemTitle) return { error: "each item requires a title" };
    const item: ServiceOrderItem = {
      id: str(r.id, 100) || randomUUID(),
      kind,
      title: itemTitle,
    };
    if (kind === "hymn") {
      const n = typeof r.hymnNumber === "number" ? Math.floor(r.hymnNumber) : NaN;
      if (!Number.isFinite(n) || n <= 0) return { error: "hymn items require a positive hymnNumber" };
      item.hymnNumber = n;
    }
    if (kind === "scripture") {
      const ref = str(r.verseRef, 200) || str(r.scriptureRef, 200);
      if (!ref) return { error: "scripture items require verseRef or scriptureRef" };
      item.scriptureRef = str(r.scriptureRef, 200) || ref;
      item.verseRef = ref;
      const text = str(r.verseText, 2000);
      if (text) item.verseText = text;
    }
    if (kind === "countdown") {
      const mins = typeof r.minutes === "number" ? r.minutes : NaN;
      if (!Number.isFinite(mins) || mins <= 0 || mins > 600) return { error: "countdown items require minutes between 0 and 600" };
      item.minutes = mins;
    }
    const notes = str(r.notes, 500);
    if (notes) item.notes = notes;
    items.push(item);
  }

  return { title, sabbathDate, items };
}

export function newServiceOrder(input: ServiceOrderInput): ServiceOrder {
  const now = new Date().toISOString();
  return { id: randomUUID(), ...input, createdAt: now, updatedAt: now };
}
