// In-memory presenter rooms (single container process). Keyed by short code.
import type { ServiceOrderItem } from "./office-types";

export interface PresenterSlide {
  kind: "verse" | "text";
  text: string;
  ref?: string;
  title?: string;
}

export interface PresenterQueue {
  orderId: string;
  orderTitle: string;
  index: number;
  items: ServiceOrderItem[];
}

export interface PresenterState {
  room: string;
  hymnNumber: number | null;
  verse: number;
  blank: boolean;
  scale: number;
  presenting: boolean;
  seq: number;
  updatedAt: string;
  // Service-order run-sheet (optional; null = classic hymn-only flow).
  queue: PresenterQueue | null;
  // Current verse/text slide override (Bible "Present verse" or a
  // scripture/text queue item). While set, the presenter screen shows it
  // instead of the hymn verse.
  slide: PresenterSlide | null;
}

type Listener = (s: PresenterState) => void;

interface Room { state: PresenterState; listeners: Set<Listener> }

const g = globalThis as unknown as { __sdaPresenterRooms?: Map<string, Room> };
if (!g.__sdaPresenterRooms) g.__sdaPresenterRooms = new Map();
const rooms = g.__sdaPresenterRooms;

export function normalizeRoom(raw: string | null | undefined): string {
  return (raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
}

/** Client-side room resolution shared by Bible Browser / Service Order:
 *  ?room= URL param first, then the room the hymnal last used on this
 *  device (localStorage), else "" (server falls back to DEFAULT). */
export function resolvePresenterRoom(): string {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("room");
    if (fromUrl) return normalizeRoom(fromUrl);
    const saved = window.localStorage.getItem("sda-presenter-room");
    if (saved) return normalizeRoom(saved);
  } catch { /* non-browser environment */ }
  return "";
}

export function getRoom(codeRaw: string): Room {
  const code = normalizeRoom(codeRaw) || "DEFAULT";
  let room = rooms.get(code);
  if (!room) {
    room = {
      state: {
        room: code, hymnNumber: null, verse: 0, blank: false, scale: 1,
        presenting: false, seq: 0, updatedAt: new Date().toISOString(),
        queue: null, slide: null,
      },
      listeners: new Set(),
    };
    rooms.set(code, room);
  }
  return room;
}

const KIND_VALUES = ["hymn", "scripture", "text"] as const;
const strSlice = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

function sanitizeItem(raw: unknown): ServiceOrderItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const kind = KIND_VALUES.includes(r.kind as ServiceOrderItem["kind"]) ? (r.kind as ServiceOrderItem["kind"]) : "text";
  const item: ServiceOrderItem = {
    id: strSlice(r.id, 100) || `item-${Math.random().toString(36).slice(2, 10)}`,
    kind,
    title: strSlice(r.title, 300),
  };
  if (typeof r.hymnNumber === "number" && Number.isFinite(r.hymnNumber)) item.hymnNumber = Math.floor(r.hymnNumber);
  if (typeof r.scriptureRef === "string" && r.scriptureRef) item.scriptureRef = r.scriptureRef.slice(0, 200);
  if (typeof r.verseText === "string" && r.verseText) item.verseText = r.verseText.slice(0, 2000);
  if (typeof r.verseRef === "string" && r.verseRef) item.verseRef = r.verseRef.slice(0, 200);
  if (typeof r.notes === "string" && r.notes) item.notes = r.notes.slice(0, 500);
  return item;
}

function sanitizeQueue(raw: unknown): PresenterQueue | null {
  if (raw === null || typeof raw !== "object") return null;
  const q = raw as Record<string, unknown>;
  const items = (Array.isArray(q.items) ? q.items : [])
    .map(sanitizeItem)
    .filter((i): i is ServiceOrderItem => i !== null);
  const rawIndex = typeof q.index === "number" && Number.isFinite(q.index) ? Math.floor(q.index) : 0;
  return {
    orderId: strSlice(q.orderId, 100),
    orderTitle: strSlice(q.orderTitle, 300),
    index: items.length ? Math.min(Math.max(0, rawIndex), items.length - 1) : 0,
    items,
  };
}

function sanitizeSlide(raw: unknown): PresenterSlide | null {
  if (raw === null || typeof raw !== "object") return null;
  const sl = raw as Record<string, unknown>;
  const slide: PresenterSlide = {
    kind: sl.kind === "verse" ? "verse" : "text",
    text: strSlice(sl.text, 2000),
  };
  if (typeof sl.ref === "string" && sl.ref) slide.ref = sl.ref.slice(0, 200);
  if (typeof sl.title === "string" && sl.title) slide.title = sl.title.slice(0, 300);
  return slide;
}

/** Derives hymnNumber/slide from the queue's current item. */
function applyCurrentQueueItem(s: PresenterState): void {
  const item = s.queue?.items[s.queue.index];
  if (!item) { s.slide = null; return; }
  if (item.kind === "hymn") {
    if (typeof item.hymnNumber === "number") { s.hymnNumber = item.hymnNumber; s.verse = 0; }
    s.slide = null;
  } else if (item.kind === "scripture") {
    s.slide = { kind: "verse", text: item.verseText || "", ref: item.verseRef || item.scriptureRef || "", title: item.title };
  } else {
    s.slide = { kind: "text", text: item.title, title: item.title };
  }
}

/** Control patch: presenter state fields plus the transient queueIndex
 *  command (advance to an index within the current queue). */
export interface PresenterPatch extends Partial<PresenterState> {
  queueIndex?: number;
}

export function applyPatch(codeRaw: string, patch: PresenterPatch): PresenterState {
  const room = getRoom(codeRaw);
  const s = room.state;
  const hasQueueField = patch.queue !== undefined;
  const hasQueueIndex = typeof patch.queueIndex === "number" && Number.isFinite(patch.queueIndex as number);
  if (typeof patch.hymnNumber === "number" && Number.isFinite(patch.hymnNumber)) {
    s.hymnNumber = patch.hymnNumber;
    s.verse = 0;
    // A direct hymn cue clears any verse/text slide — unless the same patch
    // is echoing state back (slide/queue fields present, e.g. the presenter
    // screen broadcasting its own local verse changes).
    if (patch.slide === undefined && !hasQueueField && !hasQueueIndex) s.slide = null;
  }
  if (hasQueueField) {
    s.queue = sanitizeQueue(patch.queue);
    if (s.queue) applyCurrentQueueItem(s);
    else s.slide = null;
  }
  // queueIndex applies after a queue set in the same patch (e.g. Present:
  // {queue, queueIndex:0}), as well as on its own against the current queue.
  if (hasQueueIndex && s.queue) {
    s.queue.index = Math.min(Math.max(0, Math.floor(patch.queueIndex as number)), Math.max(0, s.queue.items.length - 1));
    applyCurrentQueueItem(s);
  }
  if (patch.slide !== undefined) s.slide = sanitizeSlide(patch.slide);
  if (typeof patch.verse === "number" && Number.isFinite(patch.verse)) s.verse = Math.max(0, Math.floor(patch.verse));
  if (typeof patch.blank === "boolean") s.blank = patch.blank;
  if (typeof patch.scale === "number" && Number.isFinite(patch.scale)) s.scale = Math.min(1.5, Math.max(0.8, Math.round(patch.scale * 10) / 10));
  if (typeof patch.presenting === "boolean") s.presenting = patch.presenting;
  s.seq += 1;
  s.updatedAt = new Date().toISOString();
  for (const fn of room.listeners) { try { fn(s); } catch { /* dead listener */ } }
  return s;
}

export function subscribe(codeRaw: string, fn: Listener): () => void {
  const room = getRoom(codeRaw);
  room.listeners.add(fn);
  return () => { room.listeners.delete(fn); };
}
