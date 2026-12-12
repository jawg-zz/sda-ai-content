"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface HymnVerse { label: string; text: string }
interface Hymn { number: number; title: string; section: string; verses: HymnVerse[] }
import type { PresenterQueue, PresenterSlide } from "@/lib/presenter";

interface RemoteState {
  room: string; hymnNumber: number | null; verse: number; blank: boolean; scale: number; presenting: boolean; seq: number;
  queue?: PresenterQueue | null; slide?: PresenterSlide | null;
}

function itemLabel(item: PresenterQueue["items"][number] | undefined): string {
  if (!item) return "—";
  if (item.kind === "hymn") return `#${item.hymnNumber ?? "?"} — ${item.title}`;
  if (item.kind === "scripture") return `📖 ${item.verseRef || item.scriptureRef || item.title}`;
  return `📄 ${item.title}`;
}

const bigBtn: React.CSSProperties = {
  minHeight: 64, fontSize: 20, borderRadius: 14, border: "1px solid #999",
  background: "#1f3a93", color: "#fff", fontWeight: 700, cursor: "pointer",
};
const smallBtn: React.CSSProperties = { ...bigBtn, minHeight: 52, fontSize: 16, background: "#444" };

export default function PresenterRemote() {
  const [room, setRoom] = useState("");
  const [joined, setJoined] = useState(false);
  const [state, setState] = useState<RemoteState | null>(null);
  const [hymns, setHymns] = useState<Hymn[]>([]);
  const [jump, setJump] = useState("");
  const [error, setError] = useState("");
  const lastSeq = useRef(0);

  useEffect(() => {
    fetch("/hymns.json").then((r) => r.json()).then((d) => setHymns(Array.isArray(d) ? d : [])).catch(() => {});
    const params = new URLSearchParams(window.location.search);
    const code = (params.get("room") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    if (code) { setRoom(code); setJoined(true); }
  }, []);

  const control = useCallback(async (patch: Record<string, unknown>) => {
    if (!room) return;
    const body = { room, ...patch };
    // Same-device fallback (remote tab/panel on the presenting machine).
    try { new BroadcastChannel(`sda-presenter-${room}`).postMessage(body); } catch { /* unsupported */ }
    try {
      const res = await fetch("/api/presenter/control", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.state) { lastSeq.current = data.state.seq; setState(data.state); }
      else setError(data.error || "Control failed");
    } catch { setError("Could not reach presenter server (BroadcastChannel fallback may still work)."); }
  }, [room]);

  useEffect(() => {
    if (!joined || !room) return;
    let es: EventSource | null = null;
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel(`sda-presenter-${room}`);
      bc.onmessage = (e) => { if (e.data) setState((prev) => ({ ...(prev || {}), ...e.data } as RemoteState)); };
    } catch { /* SSE still works */ }
    es = new EventSource(`/api/presenter/stream?room=${encodeURIComponent(room)}`);
    es.onmessage = (e) => {
      try {
        const st = JSON.parse(e.data);
        if (typeof st.seq === "number" && st.seq > 0) { lastSeq.current = st.seq; setState(st); }
      } catch { /* ignore */ }
    };
    es.onerror = () => setError("Reconnecting to presenter…");
    return () => { es?.close(); bc?.close(); };
  }, [joined, room]);

  const hymn = hymns.find((h) => h.number === state?.hymnNumber) ?? null;
  const verseIdx = hymn ? Math.min(state?.verse ?? 0, hymn.verses.length - 1) : 0;

  if (!joined) {
    return (
      <main style={{ padding: 20, maxWidth: 480, margin: "0 auto", display: "grid", gap: 14 }}>
        <h1>📱 Hymnal Presenter Remote</h1>
        <p>Open the presenter on the church screen, tap <strong>📱 Remote</strong> there, then enter its room code here.</p>
        <input value={room} onChange={(e) => setRoom(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8))}
          placeholder="Room code e.g. K7P2QX" aria-label="Room code"
          style={{ fontSize: 24, padding: 14, borderRadius: 12, textTransform: "uppercase" }} />
        <button style={bigBtn} disabled={room.length < 4} onClick={() => setJoined(true)}>Join room</button>
        <a href="/">← Back to SDA Content Generator</a>
      </main>
    );
  }

  return (
    <main style={{ padding: 16, maxWidth: 560, margin: "0 auto", display: "grid", gap: 12 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ fontSize: 22 }}>📱 Remote · {room}</h1>
        <a href="/">✕ Exit</a>
      </header>
      {error && <p role="alert">{error}</p>}

      <section aria-live="polite" style={{ border: "1px solid #888", borderRadius: 14, padding: 14 }}>
        <div style={{ fontWeight: 700, fontSize: 18 }}>
          {state?.slide
            ? (state.slide.kind === "verse" ? `📖 ${state.slide.ref || state.slide.title || "Scripture"}` : `📄 ${state.slide.title || "Service item"}`)
            : hymn ? `#${hymn.number} — ${hymn.title}` : "No hymn selected on presenter yet"}
        </div>
        <div>{state ? (state.presenting ? "🟢 Presenting" : "⚪ Not presenting") : "Connecting…"} · Scale {state?.scale ?? 1}×</div>
        {state?.slide && !state.blank && (
          <div style={{ marginTop: 8 }}>
            <div style={{ whiteSpace: "pre-wrap" }}>{state.slide.text}</div>
            {state.slide.ref && state.slide.kind === "verse" && <div style={{ opacity: 0.7 }}>{state.slide.ref}</div>}
          </div>
        )}
        {hymn && !state?.slide && !state?.blank && (
          <div style={{ marginTop: 8 }}>
            <div style={{ opacity: 0.8 }}>{hymn.verses[verseIdx]?.label || `Verse ${verseIdx + 1}`}</div>
            <div style={{ whiteSpace: "pre-wrap" }}>{hymn.verses[verseIdx]?.text}</div>
            <div style={{ opacity: 0.7 }}>Slide {verseIdx + 1} of {hymn.verses.length}</div>
          </div>
        )}
        {state?.blank && <div style={{ marginTop: 8, fontWeight: 700 }}>⬛ BLANK SCREEN</div>}
      </section>

      {state?.queue && (
        <section aria-label="Service order queue" style={{ border: "2px solid #163b2b", borderRadius: 14, padding: 14, display: "grid", gap: 8 }}>
          <div style={{ fontWeight: 700, fontSize: 17 }}>📋 {state.queue.orderTitle}</div>
          <div>Item {state.queue.index + 1} of {state.queue.items.length}</div>
          <div><span style={{ opacity: 0.75 }}>Now:</span> <strong>{itemLabel(state.queue.items[state.queue.index])}</strong></div>
          <div><span style={{ opacity: 0.75 }}>Next:</span> {itemLabel(state.queue.items[state.queue.index + 1])}{state.queue.index + 1 >= state.queue.items.length ? " (final item)" : ""}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <button style={bigBtn} disabled={state.queue.index <= 0} onClick={() => control({ queueIndex: state.queue!.index - 1 })}>◀ Prev item</button>
            <button style={bigBtn} disabled={state.queue.index >= state.queue.items.length - 1} onClick={() => control({ queueIndex: state.queue!.index + 1 })}>Next item ▶</button>
          </div>
        </section>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <button style={bigBtn} onClick={() => control({ verseDelta: -1 })}>◀ Prev verse</button>
        <button style={bigBtn} onClick={() => control({ verseDelta: 1 })}>Next verse ▶</button>
        <button style={bigBtn} onClick={() => control({ blankToggle: true })}>{state?.blank ? "Show screen" : "⬛ Blank (B)"}</button>
        <button style={bigBtn} onClick={() => control({ presenting: !(state?.presenting ?? false) })}>
          {state?.presenting ? "Exit presenter" : "Enter presenter"}
        </button>
        <button style={smallBtn} onClick={() => control({ scaleDelta: -0.1 })}>A− smaller</button>
        <button style={smallBtn} onClick={() => control({ scaleDelta: 0.1 })}>A+ larger</button>
        <button style={smallBtn} onClick={() => { if (hymn) control({ hymnNumber: previousNumber(hymn.number) }); }}>← Prev hymn</button>
        <button style={smallBtn} onClick={() => { if (hymn) control({ hymnNumber: nextNumber(hymn.number) }); }}>Next hymn →</button>
      </div>

      <form style={{ display: "flex", gap: 8 }} onSubmit={(e) => { e.preventDefault(); const n = parseInt(jump, 10); if (Number.isFinite(n)) control({ hymnNumber: n }); }}>
        <input value={jump} onChange={(e) => setJump(e.target.value)} inputMode="numeric" type="number" placeholder="Go to hymn #" aria-label="Go to hymn number"
          style={{ flex: 1, fontSize: 18, padding: 12, borderRadius: 12 }} />
        <button style={{ ...smallBtn, padding: "0 18px" }} type="submit">Go</button>
      </form>
      <p style={{ opacity: 0.75 }}>Presenter screen updates instantly over SSE; on the same device this also works via BroadcastChannel.</p>
    </main>
  );

  function previousNumber(n: number) { const i = hymns.findIndex((h) => h.number === n); return i > 0 ? hymns[i - 1].number : n; }
  function nextNumber(n: number) { const i = hymns.findIndex((h) => h.number === n); return i >= 0 && i < hymns.length - 1 ? hymns[i + 1].number : n; }
}
