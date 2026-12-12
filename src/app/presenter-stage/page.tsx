"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PresenterCountdown, PresenterQueue, PresenterSlide } from "@/lib/presenter";

interface HymnVerse { label: string; text: string }
interface Hymn { number: number; title: string; verses: HymnVerse[] }
interface StageState {
  room: string; hymnNumber: number | null; verse: number; blank: boolean; scale: number; presenting: boolean; seq: number;
  queue?: PresenterQueue | null; slide?: PresenterSlide | null;
  alert?: { text: string; expiresAt: string } | null;
  countdown?: PresenterCountdown | null;
}

function fmtCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

const panel: React.CSSProperties = {
  background: "#141414", color: "#f5f0e1", border: "1px solid #3a3a3a",
  borderRadius: 16, padding: "1rem 1.25rem",
};

/**
 * Musicians / song-leader stage display: read-only mirror of the presenter
 * room (Now playing, current + next verse, queue progress, countdown,
 * alert ticker). Subscribes over SSE + BroadcastChannel; sends nothing.
 */
export default function PresenterStage() {
  const [room, setRoom] = useState("");
  const [state, setState] = useState<StageState | null>(null);
  const [hymns, setHymns] = useState<Hymn[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const lastSeq = useRef(0);

  useEffect(() => {
    fetch("/hymns.json").then((r) => r.json()).then((d) => setHymns(Array.isArray(d) ? d : [])).catch(() => {});
    const params = new URLSearchParams(window.location.search);
    const fromUrl = (params.get("room") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    let code = fromUrl;
    if (!code) {
      try { code = (localStorage.getItem("sda-presenter-room") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8); } catch { /* ignore */ }
    }
    setRoom(code || "DEFAULT");
  }, []);

  useEffect(() => {
    if (!room) return;
    let es: EventSource | null = null;
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel(`sda-presenter-${room}`);
      bc.onmessage = (e) => { if (e.data) setState((prev) => ({ ...(prev || {}), ...e.data } as StageState)); };
    } catch { /* SSE still works */ }
    es = new EventSource(`/api/presenter/stream?room=${encodeURIComponent(room)}`);
    es.onmessage = (e) => {
      try {
        const st = JSON.parse(e.data) as StageState;
        if (typeof st.seq === "number" && st.seq > 0) { lastSeq.current = st.seq; setState(st); }
      } catch { /* ignore */ }
    };
    return () => { es?.close(); bc?.close(); };
  }, [room]);

  useEffect(() => {
    if (!state?.countdown && !state?.alert) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [state?.countdown, state?.alert]);

  const view = useMemo(() => {
    if (!state) return null;
    const hymn = hymns.find((h) => h.number === state.hymnNumber) ?? null;
    const verseIdx = hymn ? Math.min(state.verse ?? 0, hymn.verses.length - 1) : 0;
    const currentVerse = hymn ? hymn.verses[verseIdx] : undefined;
    const nextVerse = hymn ? hymn.verses[verseIdx + 1] : undefined;
    const queue = state.queue ?? null;
    const currentItem = queue ? queue.items[queue.index] : undefined;
    const nextItem = queue ? queue.items[queue.index + 1] : undefined;
    const nowPlaying = state.slide
      ? (state.slide.kind === "verse" ? `📖 ${state.slide.ref || state.slide.title || "Scripture"}`
        : state.slide.kind === "countdown" ? `⏳ ${state.slide.title || "Countdown"}`
        : `📄 ${state.slide.title || "Service item"}`)
      : hymn ? `#${hymn.number} — ${hymn.title}`
      : currentItem ? currentItem.title
      : "—";
    const currentText = state.slide
      ? (state.slide.kind === "countdown" ? "" : state.slide.text)
      : currentVerse?.text ?? "";
    const currentLabel = state.slide
      ? (state.slide.kind === "verse" ? (state.slide.ref || "Scripture") : (state.slide.title || ""))
      : (currentVerse?.label || (hymn ? `Verse ${verseIdx + 1}` : ""));
    const nextItemLabel = !nextItem ? "— (final item)"
      : nextItem.kind === "hymn" ? `🎵 #${nextItem.hymnNumber ?? "?"} — ${nextItem.title}`
      : nextItem.kind === "scripture" ? `📖 ${nextItem.verseRef || nextItem.scriptureRef || nextItem.title}`
      : nextItem.kind === "countdown" ? `⏳ Countdown — ${nextItem.minutes ?? 5} min (${nextItem.title})`
      : `📄 ${nextItem.title}`;
    return { hymn, currentVerse, nextVerse, queue, nextItemLabel, nowPlaying, currentText, currentLabel };
  }, [state, hymns]);

  const alertActive = !!state?.alert && Date.parse(state.alert.expiresAt) > now;
  const countdownMs = state?.countdown ? Math.max(0, Date.parse(state.countdown.endsAt) - now) : 0;
  const countdownActive = !!state?.countdown;

  if (!room) return <main style={{ padding: 20, background: "#000", minHeight: "100vh", color: "#fff" }}>Loading stage display…</main>;

  return (
    <main style={{ background: "#000", color: "#f5f0e1", minHeight: "100vh", padding: 14, display: "grid", gap: 12, alignContent: "start", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ fontSize: "clamp(18px,3vw,28px)", margin: 0 }}>🎤 Stage · Room {room}</h1>
        <span style={{ opacity: 0.8 }}>
          {state ? (state.presenting ? "🟢 Presenting" : "⚪ Not presenting") : "Connecting…"}
          {view?.queue ? ` · 📋 ${view.queue.orderTitle} · Item ${view.queue.index + 1}/${view.queue.items.length}` : ""}
        </span>
      </header>

      {state?.blank && (
        <div style={{ ...panel, textAlign: "center", fontSize: "clamp(24px,5vw,44px)", fontWeight: 800 }}>⬛ BLANK SCREEN</div>
      )}

      {alertActive && state?.alert && (
        <div role="status" style={{ background: "#1e293b", border: "2px solid #d97706", borderRadius: 14, padding: "12px 16px", fontSize: "clamp(18px,3.4vw,30px)", fontWeight: 700 }}>
          📢 {state.alert.text}
        </div>
      )}

      {countdownActive && state?.countdown && (
        <div style={{ ...panel, textAlign: "center" }} aria-label={`Countdown ${fmtCountdown(countdownMs)}`}>
          <div style={{ fontSize: "clamp(14px,2.4vw,22px)", letterSpacing: "0.1em", textTransform: "uppercase", color: "#fcd34d", fontWeight: 700 }}>
            ⏳ {state.countdown.label || "Countdown"}
          </div>
          <div style={{ fontSize: "clamp(48px,12vw,120px)", fontWeight: 800, lineHeight: 1.05, fontVariantNumeric: "tabular-nums" }}>{fmtCountdown(countdownMs)}</div>
        </div>
      )}

      <section style={panel} aria-label="Now playing">
        <div style={{ fontSize: "clamp(13px,2vw,18px)", opacity: 0.75, letterSpacing: "0.08em", textTransform: "uppercase" }}>Now playing</div>
        <div style={{ fontSize: "clamp(24px,4.5vw,44px)", fontWeight: 800, marginTop: 4 }}>{view?.nowPlaying ?? "—"}</div>
      </section>

      <section style={panel} aria-label="Current verse">
        <div style={{ fontSize: "clamp(13px,2vw,18px)", opacity: 0.75, letterSpacing: "0.08em", textTransform: "uppercase" }}>
          Current{view?.currentLabel ? ` · ${view.currentLabel}` : ""}
        </div>
        <div style={{ fontSize: "clamp(24px,4.8vw,52px)", lineHeight: 1.25, whiteSpace: "pre-wrap", marginTop: 6 }}>
          {view?.currentText || (state?.slide?.kind === "countdown" ? "(countdown above)" : "—")}
        </div>
      </section>

      <section style={{ ...panel, opacity: 0.92 }} aria-label="Next verse">
        <div style={{ fontSize: "clamp(13px,2vw,18px)", opacity: 0.75, letterSpacing: "0.08em", textTransform: "uppercase" }}>
          Next verse{view?.nextVerse ? ` · ${view.nextVerse.label || ""}` : ""}
        </div>
        <div style={{ fontSize: "clamp(18px,3.2vw,32px)", lineHeight: 1.3, whiteSpace: "pre-wrap", marginTop: 6 }}>
          {view?.nextVerse?.text || "—"}
        </div>
      </section>

      {view?.queue && (
        <section style={panel} aria-label="Next service item">
          <div style={{ fontSize: "clamp(13px,2vw,18px)", opacity: 0.75, letterSpacing: "0.08em", textTransform: "uppercase" }}>Next item</div>
          <div style={{ fontSize: "clamp(20px,3.6vw,36px)", fontWeight: 700, marginTop: 4 }}>{view.nextItemLabel}</div>
        </section>
      )}
    </main>
  );
}
