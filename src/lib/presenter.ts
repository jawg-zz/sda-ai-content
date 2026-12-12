// In-memory presenter rooms (single container process). Keyed by short code.
export interface PresenterState {
  room: string;
  hymnNumber: number | null;
  verse: number;
  blank: boolean;
  scale: number;
  presenting: boolean;
  seq: number;
  updatedAt: string;
}

type Listener = (s: PresenterState) => void;

interface Room { state: PresenterState; listeners: Set<Listener> }

const g = globalThis as unknown as { __sdaPresenterRooms?: Map<string, Room> };
if (!g.__sdaPresenterRooms) g.__sdaPresenterRooms = new Map();
const rooms = g.__sdaPresenterRooms;

export function normalizeRoom(raw: string | null | undefined): string {
  return (raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
}

export function getRoom(codeRaw: string): Room {
  const code = normalizeRoom(codeRaw) || "DEFAULT";
  let room = rooms.get(code);
  if (!room) {
    room = {
      state: { room: code, hymnNumber: null, verse: 0, blank: false, scale: 1, presenting: false, seq: 0, updatedAt: new Date().toISOString() },
      listeners: new Set(),
    };
    rooms.set(code, room);
  }
  return room;
}

export function applyPatch(codeRaw: string, patch: Partial<PresenterState>): PresenterState {
  const room = getRoom(codeRaw);
  const s = room.state;
  if (typeof patch.hymnNumber === "number" && Number.isFinite(patch.hymnNumber)) { s.hymnNumber = patch.hymnNumber; s.verse = 0; }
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
