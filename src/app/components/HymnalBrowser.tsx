"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PresenterAlert, PresenterCountdown, PresenterQueue, PresenterSlide } from "@/lib/presenter";

interface HymnVerse {
  label: string;
  text: string;
  type?: "verse" | "chorus" | "refrain";
  number?: number;
}

interface Hymn {
  number: number;
  title: string;
  section: string;
  subsection?: string;
  author?: string;
  category?: string;
  key?: string;
  verses: HymnVerse[];
}

interface HymnalBrowserProps {
  onClose?: () => void;
}

const FAVORITES_KEY = "sda-hymnal-favorites";
const RECENT_KEY = "sda-hymnal-recent";

const isRefrain = (label: string) => /refrain/i.test(label);

const isTypingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "SELECT" ||
    tag === "TEXTAREA" ||
    target.isContentEditable
  );
};

const readStoredNumbers = (key: string): number[] => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((n): n is number => typeof n === "number")
      : [];
  } catch {
    return [];
  }
};

const writeStoredNumbers = (key: string, value: number[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be unavailable (private mode); favorites simply won't persist.
  }
};

export default function HymnalBrowser({ onClose }: HymnalBrowserProps) {
  const [hymns, setHymns] = useState<Hymn[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeTab, setActiveTab] = useState<"browse" | "search" | "favorites">("browse");
  const [selectedSection, setSelectedSection] = useState("All");
  const [selectedHymn, setSelectedHymn] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [favorites, setFavorites] = useState<number[]>([]);
  const [recent, setRecent] = useState<number[]>([]);
  const [fontSize, setFontSize] = useState(1.1);
  const [copyStatus, setCopyStatus] = useState<"" | "Copied!" | "Copy failed">("");
  const [viewMode, setViewMode] = useState<"reading" | "presenter">("reading");
  const [presenterVerse, setPresenterVerse] = useState(0);
  const [presenterScale, setPresenterScale] = useState(1);
  const [fitSize, setFitSize] = useState(48);
  const [presenterBlank, setPresenterBlank] = useState(false);
  const [chromeVisible, setChromeVisible] = useState(true);
  const [jumpNumber, setJumpNumber] = useState("");
  const [linkCopied, setLinkCopied] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const [remoteSlide, setRemoteSlide] = useState<PresenterSlide | null>(null);
  const [remoteQueue, setRemoteQueue] = useState<PresenterQueue | null>(null);
  const remoteQueueRef = useRef<PresenterQueue | null>(null);
  const [remoteAlert, setRemoteAlert] = useState<PresenterAlert | null>(null);
  const [remoteCountdown, setRemoteCountdown] = useState<PresenterCountdown | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const autoAdvancedForRef = useRef<string | null>(null);
  const [remoteCopied, setRemoteCopied] = useState(false);
  const suppressBroadcast = useRef(0);
  const lastRemoteSeq = useRef(0); // seq 0 = untouched room; ignore its defaults
  const broadcastChannel = useRef<BroadcastChannel | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const linkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chromeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivity = useRef(0);
  const deepLinkApplied = useRef(false);
  const previousFocus = useRef<HTMLElement | null>(null);
  const presenterRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const slideRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = (params.get("room") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    if (!code) code = Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
    setRoomCode(code);
    try { localStorage.setItem("sda-presenter-room", code); } catch { /* storage unavailable */ }
    if (!params.get("room")) {
      params.set("room", code);
      window.history.replaceState({}, "", `${window.location.pathname}?${params.toString()}`);
    }
  }, []);

  useEffect(() => {
    setFavorites(readStoredNumbers(FAVORITES_KEY));
    setRecent(readStoredNumbers(RECENT_KEY));
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetch("/hymns.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load hymns: ${res.status}`);
        return res.json();
      })
      .then((data: Hymn[]) => {
        if (cancelled) return;
        setHymns(Array.isArray(data) ? data : []);
        setLoadError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error("Error loading hymns:", err);
        setLoadError("Could not load the hymnal. Please try again later.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Deep link: /?hymn=108 or /?hymn=108&present=1
  useEffect(() => {
    if (deepLinkApplied.current || !hymns.length) return;
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("hymn");
    const present = params.get("present");
    const wantsPresenter = present === "1" || present === "true";
    let targetNumber: number | null = null;

    if (raw) {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && hymns.some((h) => h.number === parsed)) {
        targetNumber = parsed;
      }
    } else if (wantsPresenter) {
      targetNumber = hymns[0]?.number ?? null;
    }

    if (targetNumber !== null) {
      setSelectedHymn(targetNumber);
      setPresenterVerse(0);
      if (wantsPresenter) setViewMode("presenter");
    }
    deepLinkApplied.current = true;
  }, [hymns]);

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
      if (linkTimer.current) clearTimeout(linkTimer.current);
      if (chromeTimer.current) clearTimeout(chromeTimer.current);
    };
  }, []);

  const sections = useMemo(
    () => Array.from(new Set(hymns.map((h) => h.section))),
    [hymns]
  );

  const selected = useMemo(
    () => (selectedHymn === null ? null : hymns.find((h) => h.number === selectedHymn) ?? null),
    [hymns, selectedHymn]
  );

  const browseHymns = useMemo(
    () => (selectedSection === "All" ? hymns : hymns.filter((h) => h.section === selectedSection)),
    [hymns, selectedSection]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return hymns.filter(
      (h) =>
        String(h.number).includes(q) ||
        h.title.toLowerCase().includes(q) ||
        h.section.toLowerCase().includes(q) ||
        h.verses.some((v) => v.text.toLowerCase().includes(q))
    );
  }, [hymns, searchQuery]);

  const favoriteHymns = useMemo(
    () =>
      favorites
        .map((number) => hymns.find((h) => h.number === number))
        .filter((h): h is Hymn => Boolean(h)),
    [favorites, hymns]
  );

  const recentHymns = useMemo(
    () =>
      recent
        .map((number) => hymns.find((h) => h.number === number))
        .filter((h): h is Hymn => Boolean(h)),
    [recent, hymns]
  );

  const selectHymnNumber = useCallback((number: number) => {
    setSelectedHymn(number);
    setCopyStatus("");
    setLinkCopied(false);
    setPresenterBlank(false);
    setRecent((prev) => {
      const next = [number, ...prev.filter((n) => n !== number)].slice(0, 10);
      writeStoredNumbers(RECENT_KEY, next);
      return next;
    });
  }, []);

  const jumpToHymn = useCallback(() => {
    const parsed = Number.parseInt(jumpNumber, 10);
    if (!Number.isFinite(parsed)) return;
    const target = hymns.find((h) => h.number === parsed);
    if (!target) return;
    if (activeTab !== "browse") setActiveTab("browse");
    if (selectedSection !== "All") setSelectedSection("All");
    selectHymnNumber(target.number);
    setJumpNumber("");
  }, [activeTab, hymns, jumpNumber, selectHymnNumber, selectedSection]);

  const enterPresenter = useCallback(() => {
    if (!hymns.length) return;

    let target = selected;
    if (!target) {
      const pool =
        activeTab === "search"
          ? searchResults
          : activeTab === "favorites"
            ? favoriteHymns
            : browseHymns;
      target = pool[0] ?? hymns[0] ?? null;
      if (target) selectHymnNumber(target.number);
    }
    if (!target) return;

    previousFocus.current = document.activeElement as HTMLElement | null;
    setPresenterVerse(0);
    setPresenterBlank(false);
    setChromeVisible(true);
    setViewMode("presenter");
  }, [
    activeTab,
    browseHymns,
    favoriteHymns,
    hymns,
    searchResults,
    selectHymnNumber,
    selected,
  ]);

  const stepHymn = useCallback(
    (direction: -1 | 1) => {
      if (!selected) return;
      const index = hymns.findIndex((h) => h.number === selected.number);
      if (index === -1) return;
      const target = hymns[index + direction];
      if (!target) return;
      selectHymnNumber(target.number);
      setPresenterVerse(0);
    },
    [hymns, selectHymnNumber, selected]
  );

  const exportToVpc = (hymnToExport: Hymn) => {
    const vpcData = {
      Title: hymnToExport.title,
      Number: hymnToExport.number.toString(),
      Author: hymnToExport.author || "",
      Topic: hymnToExport.category || hymnToExport.section || "",
      Key: hymnToExport.key || "",
      Text: hymnToExport.verses.map((v) => v.text).join("\n\n"),
      Slides: hymnToExport.verses.map((v, i) => {
        let label = v.label;
        if (!label) {
          label = v.type === "verse" ? `Verse ${v.number ?? i + 1}` : v.type === "chorus" ? "Chorus" : `Verse ${i + 1}`;
        }
        return {
          SlideNumber: i + 1,
          Label: label,
          Content: v.text,
        };
      }),
    };

    const jsonBlob = new Blob([JSON.stringify(vpcData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(jsonBlob);
    const a = document.createElement("a");
    const sanitizedTitle = hymnToExport.title.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    a.href = url;
    a.download = `hymn_${hymnToExport.number}_${sanitizedTitle}.vpc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await presenterRef.current?.requestFullscreen();
      }
    } catch {
      // Fullscreen can be blocked by the browser; presenting still works.
    }
  };

  const changePresenterScale = (delta: number) => {
    setPresenterScale((prev) =>
      Math.min(1.5, Math.max(0.8, Math.round((prev + delta) * 10) / 10))
    );
  };

  const showChrome = useCallback(() => {
    setChromeVisible(true);
    if (chromeTimer.current) clearTimeout(chromeTimer.current);
    chromeTimer.current = setTimeout(() => setChromeVisible(false), 3500);
  }, []);

  // Auto-hide presenter chrome after a few idle seconds; any activity brings it back.
  useEffect(() => {
    if (viewMode !== "presenter") return;
    showChrome();
    const handleActivity = () => {
      const now = Date.now();
      if (now - lastActivity.current < 400) return;
      lastActivity.current = now;
      showChrome();
    };
    window.addEventListener("mousemove", handleActivity);
    window.addEventListener("pointerdown", handleActivity);
    window.addEventListener("keydown", handleActivity);
    return () => {
      window.removeEventListener("mousemove", handleActivity);
      window.removeEventListener("pointerdown", handleActivity);
      window.removeEventListener("keydown", handleActivity);
      if (chromeTimer.current) clearTimeout(chromeTimer.current);
      setChromeVisible(true);
    };
  }, [showChrome, viewMode]);

  // Move focus into the presenter overlay and restore it on exit.
  useEffect(() => {
    if (viewMode !== "presenter") return;
    if (!previousFocus.current) {
      previousFocus.current = document.activeElement as HTMLElement | null;
    }
    presenterRef.current?.focus();
    return () => {
      const target = previousFocus.current;
      if (target && target !== document.body && target.isConnected) {
        target.focus();
      } else {
        document.querySelector<HTMLElement>('button[title="Open SDA Hymnal"]')?.focus();
      }
      previousFocus.current = null;
    };
  }, [viewMode]);

  // Keep the page behind the presenter overlay from scrolling.
  useEffect(() => {
    if (viewMode !== "presenter") return;
    const previousBody = document.body.style.overflow;
    const previousHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousBody;
      document.documentElement.style.overflow = previousHtml;
    };
  }, [viewMode]);

  // Fit each slide to the available stage area instead of scrolling.
  useLayoutEffect(() => {
    if (viewMode !== "presenter") return;
    const stage = stageRef.current;
    const slide = slideRef.current;
    if (!stage || !slide) return;

    let frame = 0;
    let disposed = false;

    const fit = () => {
      if (disposed) return;
      const text = slide.querySelector<HTMLElement>(".hymnal-presenter-text");
      if (!text) return;

      const stageStyle = window.getComputedStyle(stage);
      const padY = parseFloat(stageStyle.paddingTop) + parseFloat(stageStyle.paddingBottom);
      const padX = parseFloat(stageStyle.paddingLeft) + parseFloat(stageStyle.paddingRight);
      const availH = stage.clientHeight - padY;
      const availW = stage.clientWidth - padX;
      if (availH <= 0 || availW <= 0) return;

      const max = Math.max(18, Math.min(84 * presenterScale, availH * 0.92, availW * 0.16));
      const min = 10;
      let size = max;

      const apply = (value: number) => {
        text.style.fontSize = `${value}px`;
      };
      const fits = () => slide.scrollHeight <= availH + 1 && slide.scrollWidth <= availW + 1;

      apply(size);
      while (size > min && !fits()) {
        size = Math.max(min, size - 2);
        apply(size);
      }
      setFitSize(size);
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };

    schedule();
    const observer = new ResizeObserver(schedule);
    observer.observe(stage);
    window.addEventListener("resize", schedule);
    if (document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (!disposed) schedule();
        })
        .catch(() => {});
    }
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, [presenterScale, presenterVerse, selectedHymn, viewMode, remoteSlide]);

  // Every hymn starts from its first slide (unless a remote command set the verse).
  useEffect(() => {
    if (suppressBroadcast.current > 0) return;
    setPresenterVerse(0);
  }, [selectedHymn]);

  // Client-side ticking for alert expiry + countdown display (no server
  // round-trips). Runs only while an alert/countdown is active.
  useEffect(() => {
    if (!remoteAlert && !remoteCountdown) return;
    setNowTick(Date.now());
    const t = setInterval(() => setNowTick(Date.now()), 250);
    return () => clearInterval(t);
  }, [remoteAlert, remoteCountdown]);

  const applyRemoteState = useCallback((st: {
    hymnNumber?: number | null; verse?: number; blank?: boolean; scale?: number; presenting?: boolean;
    queue?: PresenterQueue | null; queueIndex?: number; slide?: PresenterSlide | null;
    alert?: PresenterAlert | null; countdown?: PresenterCountdown | null;
  }) => {
    suppressBroadcast.current += 1;
    if (st.queue !== undefined) {
      remoteQueueRef.current = st.queue;
      setRemoteQueue(st.queue);
      if (!st.queue) setRemoteSlide(null);
    }
    if (typeof st.queueIndex === "number" && remoteQueueRef.current) {
      const q = remoteQueueRef.current;
      const idx = Math.min(Math.max(0, Math.floor(st.queueIndex)), Math.max(0, q.items.length - 1));
      const item = q.items[idx];
      if (item) {
        remoteQueueRef.current = { ...q, index: idx };
        setRemoteQueue(remoteQueueRef.current);
        if (item.kind === "hymn" && typeof item.hymnNumber === "number") {
          setSelectedHymn(item.hymnNumber);
          setRemoteSlide(null);
        } else if (item.kind === "scripture") {
          setRemoteSlide({ kind: "verse", text: item.verseText || "", ref: item.verseRef || item.scriptureRef, title: item.title });
        } else if (item.kind === "text") {
          setRemoteSlide({ kind: "text", text: item.title, title: item.title });
        }
      }
    }
    if (st.slide !== undefined) setRemoteSlide(st.slide);
    if (st.countdown !== undefined) setRemoteCountdown(st.countdown);
    if (st.alert !== undefined) setRemoteAlert(st.alert);
    if (typeof st.hymnNumber === "number") {
      setSelectedHymn(st.hymnNumber);
      // Mirror the server: a direct hymn cue clears any slide (but not when
      // this is a full-state echo carrying its own slide/queue fields).
      if (st.slide === undefined && st.queue === undefined && st.queueIndex === undefined) { setRemoteSlide(null); setRemoteCountdown(null); }
    }
    if (typeof st.verse === "number") setPresenterVerse(Math.max(0, st.verse));
    if (typeof st.blank === "boolean") setPresenterBlank(st.blank);
    if (typeof st.scale === "number") setPresenterScale(Math.min(1.5, Math.max(0.8, st.scale)));
    if (st.presenting === true) setViewMode("presenter");
    else if (st.presenting === false) setViewMode("reading");
  }, []);

  // Advance the service-order queue (local presenter keyboard/clicks and the
  // on-screen item buttons). The broadcast effect below posts the resulting
  // full state (queue+slide) to the server; the BroadcastChannel patch gives
  // same-device tabs the change instantly.
  const advanceQueue = useCallback((delta: number) => {
    const q = remoteQueueRef.current;
    if (!q || !q.items.length) return;
    const target = Math.min(Math.max(0, q.index + delta), q.items.length - 1);
    if (target === q.index) return;
    applyRemoteState({ queueIndex: target });
    try { broadcastChannel.current?.postMessage({ room: roomCode, queueIndex: target }); } catch { /* BC unavailable */ }
    // The broadcast effect suppresses the echo of remote-applied changes, so
    // post the queue advance explicitly for cross-device rooms.
    if (roomCode) {
      fetch("/api/presenter/control", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room: roomCode, queueIndex: target }) })
        .then((r) => r.json()).then((d) => { if (typeof d?.state?.seq === "number") lastRemoteSeq.current = d.state.seq; })
        .catch(() => { /* BroadcastChannel still works same-device */ });
    }
  }, [applyRemoteState, roomCode]);

  // Countdown expiry auto-advance: once per countdown activation (guarded
  // by its endsAt), only while the current queue item is that countdown.
  useEffect(() => {
    if (!remoteCountdown || !remoteQueue || !remoteSlide || remoteSlide.kind !== "countdown") return;
    const item = remoteQueue.items[remoteQueue.index];
    if (!item || item.kind !== "countdown") return;
    if (Date.parse(remoteCountdown.endsAt) > nowTick) return;
    if (autoAdvancedForRef.current === remoteCountdown.endsAt) return;
    autoAdvancedForRef.current = remoteCountdown.endsAt;
    advanceQueue(1);
  }, [nowTick, remoteCountdown, remoteQueue, remoteSlide, advanceQueue]);

  // Broadcast local presenter changes to the room (SSE server + BroadcastChannel fallback).
  useEffect(() => {
    if (!roomCode) return;
    if (suppressBroadcast.current > 0) { suppressBroadcast.current -= 1; return; }
    const payload = { room: roomCode, hymnNumber: selectedHymn, verse: presenterVerse, blank: presenterBlank, scale: presenterScale, presenting: viewMode === "presenter", queue: remoteQueue, slide: remoteSlide, alert: remoteAlert, countdown: remoteCountdown };
    broadcastChannel.current?.postMessage(payload);
    fetch("/api/presenter/control", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      .then((r) => r.json()).then((d) => { if (typeof d?.state?.seq === "number") lastRemoteSeq.current = d.state.seq; })
      .catch(() => { /* same-device BroadcastChannel still works offline */ });
  }, [roomCode, selectedHymn, presenterVerse, presenterBlank, presenterScale, viewMode, remoteQueue, remoteSlide, remoteAlert, remoteCountdown]);

  // Subscribe to room changes from remotes/other devices + same-device BroadcastChannel.
  useEffect(() => {
    if (!roomCode) return;
    const bc = new BroadcastChannel(`sda-presenter-${roomCode}`);
    broadcastChannel.current = bc;
    bc.onmessage = (e) => { if (e.data && e.data.room === roomCode) applyRemoteState(e.data); };
    const es = new EventSource(`/api/presenter/stream?room=${encodeURIComponent(roomCode)}`);
    es.onmessage = (e) => {
      try {
        const st = JSON.parse(e.data);
        if (typeof st.seq === "number") {
          if (st.seq <= lastRemoteSeq.current) return;
          lastRemoteSeq.current = st.seq;
        }
        applyRemoteState(st);
      } catch { /* ignore malformed frames */ }
    };
    return () => { es.close(); bc.close(); if (broadcastChannel.current === bc) broadcastChannel.current = null; };
  }, [roomCode, applyRemoteState]);

  const copyRemoteLink = async () => {
    const url = `${window.location.origin}/presenter-remote?room=${roomCode}`;
    try { await navigator.clipboard.writeText(url); setRemoteCopied(true); } catch { setRemoteCopied(false); }
    setTimeout(() => setRemoteCopied(false), 1800);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (viewMode === "presenter") {
          e.preventDefault();
          setViewMode("reading");
        } else {
          onClose?.();
        }
        return;
      }

      if (isTypingTarget(e.target)) return;

      if (viewMode === "presenter") {
        if (e.key === "Tab") {
          if (!chromeVisible) {
            showChrome();
            return;
          }
          const root = presenterRef.current;
          if (!root) return;
          const focusables = Array.from(
            root.querySelectorAll<HTMLElement>(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          ).filter((el) => el.offsetParent !== null);
          if (!focusables.length) {
            e.preventDefault();
            root.focus();
            return;
          }
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
          return;
        }

        const lastSlide = Math.max(0, (selected?.verses.length ?? 1) - 1);
        switch (e.key) {
          case "b":
          case "B":
            e.preventDefault();
            setPresenterBlank((prev) => !prev);
            return;
          case "ArrowRight":
          case "ArrowDown":
          case "PageDown":
          case " ":
            e.preventDefault();
            // Queue-aware: a verse/text slide has no verses to step, and at
            // a hymn's last verse "next" moves to the next service item.
            if (remoteSlide || (remoteQueue && presenterVerse >= lastSlide)) advanceQueue(1);
            else setPresenterVerse((prev) => Math.min(prev + 1, lastSlide));
            return;
          case "ArrowLeft":
          case "ArrowUp":
          case "PageUp":
            e.preventDefault();
            if (remoteSlide || (remoteQueue && presenterVerse === 0)) advanceQueue(-1);
            else setPresenterVerse((prev) => Math.max(prev - 1, 0));
            return;
          case "Home":
            e.preventDefault();
            setPresenterVerse(0);
            return;
          case "End":
            e.preventDefault();
            setPresenterVerse(lastSlide);
            return;
          default:
            return;
        }
      }

      if (selectedHymn === null) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;

      const index = hymns.findIndex((h) => h.number === selectedHymn);
      if (index === -1) return;
      const direction = e.key === "ArrowLeft" ? -1 : 1;
      const target = hymns[index + direction];
      if (target) {
        e.preventDefault();
        selectHymnNumber(target.number);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [chromeVisible, hymns, onClose, selected, selectedHymn, selectHymnNumber, showChrome, viewMode, remoteSlide, remoteQueue, advanceQueue]);

  const toggleFavorite = (number: number) => {
    setFavorites((prev) => {
      const next = prev.includes(number)
        ? prev.filter((n) => n !== number)
        : [...prev, number];
      writeStoredNumbers(FAVORITES_KEY, next);
      return next;
    });
  };

  const copyLyrics = async (hymn: Hymn) => {
    const body = [
      `Hymn ${hymn.number} — ${hymn.title}`,
      hymn.section,
      "",
      ...hymn.verses.map((v) => `${v.label}\n${v.text}`),
    ].join("\n\n");

    try {
      await navigator.clipboard.writeText(body);
      setCopyStatus("Copied!");
    } catch {
      setCopyStatus("Copy failed");
    }
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyStatus(""), 1800);
  };

  const copyLink = async (hymn: Hymn) => {
    const url = `${window.location.origin}/?hymn=${hymn.number}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
    } catch {
      setLinkCopied(false);
    }
    if (linkTimer.current) clearTimeout(linkTimer.current);
    linkTimer.current = setTimeout(() => setLinkCopied(false), 1800);
  };

  const changeFontSize = (delta: number) => {
    setFontSize((prev) =>
      Math.min(1.6, Math.max(0.9, Math.round((prev + delta) * 10) / 10))
    );
  };

  const renderDetail = (hymn: Hymn, backButtonClass: string) => {
    const index = hymns.findIndex((h) => h.number === hymn.number);
    const prev = index > 0 ? hymns[index - 1] : null;
    const next = index >= 0 && index < hymns.length - 1 ? hymns[index + 1] : null;
    const isFavorite = favorites.includes(hymn.number);

    return (
      <article className="hymnal-detail" aria-label={`Hymn ${hymn.number}: ${hymn.title}`}>
        <div className="hymnal-detail-top">
          <div>
            <div className="hymnal-number">#{hymn.number}</div>
            <h4 className="hymnal-title">{hymn.title}</h4>
            <div className="hymnal-section-label">
              {hymn.section}
              {hymn.subsection ? ` · ${hymn.subsection}` : ""}
            </div>
          </div>
          <button
            type="button"
            className={`hymnal-back-btn ${backButtonClass}`.trim()}
            onClick={() => setSelectedHymn(null)}
            aria-label="Back to hymn list"
          >
            ← Back
          </button>
        </div>

        <div className="hymnal-actions">
          <button
            type="button"
            className={`hymnal-action-btn ${isFavorite ? "active" : ""}`.trim()}
            onClick={() => toggleFavorite(hymn.number)}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
            title={isFavorite ? "Remove from favorites" : "Add to favorites"}
          >
            {isFavorite ? "★ Favorited" : "☆ Favorite"}
          </button>
          <button
            type="button"
            className="hymnal-action-btn"
            onClick={() => copyLyrics(hymn)}
            title="Copy hymn lyrics to clipboard"
          >
            {copyStatus || "Copy Lyrics"}
          </button>
          <button
            type="button"
            className="hymnal-action-btn"
            onClick={() => copyLink(hymn)}
            title="Copy a shareable link to this hymn"
            aria-label="Copy a shareable link to this hymn"
          >
            {linkCopied ? "✓ Link Copied" : "🔗 Link"}
          </button>
          <button
            type="button"
            className="hymnal-action-btn hymnal-present-btn"
            onClick={enterPresenter}
            title="Present this hymn full screen"
          >
            Present
          </button>
          <button
            type="button"
            className="hymnal-action-btn action-btn"
            onClick={() => exportToVpc(hymn)}
            title="Export hymn to VPC file format"
            aria-label="Export to VPC"
          >
            📥 Export to VPC
          </button>
          <div className="hymnal-font-controls" role="group" aria-label="Lyrics font size">
            <button
              type="button"
              className="hymnal-font-btn"
              onClick={() => changeFontSize(-0.1)}
              disabled={fontSize <= 0.9}
              aria-label="Decrease font size"
              title="Decrease font size"
            >
              A−
            </button>
            <span className="hymnal-font-value">{fontSize.toFixed(1)}×</span>
            <button
              type="button"
              className="hymnal-font-btn"
              onClick={() => changeFontSize(0.1)}
              disabled={fontSize >= 1.6}
              aria-label="Increase font size"
              title="Increase font size"
            >
              A+
            </button>
          </div>
        </div>

        <div className="hymnal-verses" style={{ fontSize: `${fontSize}rem` }}>
          {hymn.verses.map((verse, i) => (
            <div
              key={i}
              className={`hymnal-verse ${isRefrain(verse.label) ? "refrain" : ""}`.trim()}
            >
              <div className="hymnal-verse-label">{verse.label || `Verse ${i + 1}`}</div>
              <div className="hymnal-verse-text">{verse.text}</div>
            </div>
          ))}
        </div>

        <div className="hymnal-nav">
          <button
            type="button"
            className="hymnal-nav-btn"
            onClick={() => prev && selectHymnNumber(prev.number)}
            disabled={!prev}
            aria-label={prev ? `Previous hymn: ${prev.title}` : "No previous hymn"}
          >
            ← {prev ? `#${prev.number}` : "Previous"}
          </button>
          <button
            type="button"
            className="hymnal-nav-btn"
            onClick={() => next && selectHymnNumber(next.number)}
            disabled={!next}
            aria-label={next ? `Next hymn: ${next.title}` : "No next hymn"}
          >
            {next ? `#${next.number}` : "Next"} →
          </button>
        </div>
      </article>
    );
  };

  const renderListRow = (hymn: Hymn) => (
    <button
      key={hymn.number}
      type="button"
      className={`hymnal-list-item ${selectedHymn === hymn.number ? "active" : ""}`.trim()}
      onClick={() => selectHymnNumber(hymn.number)}
      aria-current={selectedHymn === hymn.number ? "true" : undefined}
      title={`${hymn.number} — ${hymn.title}`}
    >
      <span className="hymnal-list-number">{hymn.number}</span>
      <span className="hymnal-list-title">{hymn.title}</span>
    </button>
  );

  if (viewMode === "presenter" && (selected || remoteSlide)) {
    const verses = selected?.verses ?? [];
    const slideCount = Math.max(1, verses.length);
    const verse = verses[presenterVerse] ?? verses[0];
    const verseLabel = verse?.label || `Verse ${presenterVerse + 1}`;
    const isFirstSlide = presenterVerse === 0;
    const isLastSlide = presenterVerse >= verses.length - 1;
    const hymnIndex = selected ? hymns.findIndex((h) => h.number === selected.number) : -1;
    const hasPrevHymn = hymnIndex > 0;
    const hasNextHymn = hymnIndex >= 0 && hymnIndex < hymns.length - 1;
    // Verse/text slide mode (service-order scripture/text item, or a verse
    // presented from the Bible Browser): same stage + auto-fit as lyrics.
    const slideMode = !!remoteSlide;
    const slideLabel = slideMode
      ? (remoteSlide?.kind === "verse" ? (remoteSlide?.ref || "Scripture") : (remoteSlide?.title || "Service Order"))
      : verseLabel;
    const alertActive = !!remoteAlert && Date.parse(remoteAlert.expiresAt) > nowTick;
    const countdownMsLeft = remoteCountdown ? Math.max(0, Date.parse(remoteCountdown.endsAt) - nowTick) : 0;
    const countdownFullscreen = !!remoteCountdown && (remoteSlide?.kind === "countdown" || presenterBlank);
    const cdTotalSecs = Math.ceil(countdownMsLeft / 1000);
    const cdH = Math.floor(cdTotalSecs / 3600);
    const cdM = Math.floor((cdTotalSecs % 3600) / 60);
    const cdS = cdTotalSecs % 60;
    const pad2 = (n: number) => String(n).padStart(2, "0");
    const countdownText = cdH > 0 ? `${cdH}:${pad2(cdM)}:${pad2(cdS)}` : `${pad2(cdM)}:${pad2(cdS)}`;
    const queueAtFirst = !remoteQueue || remoteQueue.index <= 0;
    const queueAtLast = !remoteQueue || remoteQueue.index >= remoteQueue.items.length - 1;

    const overlay = (
      <div
        className={`hymnal-presenter ${chromeVisible ? "" : "is-idle"}`.trim()}
        ref={presenterRef}
        role="dialog"
        aria-modal="true"
        aria-label={slideMode ? `Presenter: ${remoteSlide?.ref || remoteSlide?.title || "Slide"}` : `Presenter: Hymn ${selected?.number}, ${selected?.title}`}
        tabIndex={-1}
      >
        <div className="hymnal-presenter-top">
          <div className="hymnal-presenter-heading">
            {selected ? (
              <>
                <span className="hymnal-presenter-number">#{selected.number}</span>
                <span className="hymnal-presenter-title">{selected.title}</span>
              </>
            ) : (
              <span className="hymnal-presenter-title">{remoteSlide?.title || remoteSlide?.ref || "Service Order"}</span>
            )}
            {remoteQueue && (
              <span className="hymnal-presenter-title" style={{ opacity: 0.75, fontSize: "0.8em" }}>
                📋 {remoteQueue.orderTitle} · Item {remoteQueue.index + 1} of {remoteQueue.items.length}
              </span>
            )}
          </div>
          <div className="hymnal-presenter-controls">
            <button
              type="button"
              className="hymnal-presenter-btn"
              onClick={() => changePresenterScale(-0.1)}
              disabled={presenterScale <= 0.8}
              aria-label="Decrease lyric size"
              title="Decrease lyric size"
            >
              A−
            </button>
            <button
              type="button"
              className="hymnal-presenter-btn"
              onClick={() => changePresenterScale(0.1)}
              disabled={presenterScale >= 1.5}
              aria-label="Increase lyric size"
              title="Increase lyric size"
            >
              A+
            </button>
            <button
              type="button"
              className={`hymnal-presenter-btn ${presenterBlank ? "active" : ""}`.trim()}
              onClick={() => setPresenterBlank((prev) => !prev)}
              aria-pressed={presenterBlank}
              title="Toggle blank screen (B)"
            >
              {presenterBlank ? "Show (B)" : "Blank (B)"}
            </button>
            {remoteQueue && (
              <>
                <button type="button" className="hymnal-presenter-btn" onClick={() => advanceQueue(-1)} disabled={queueAtFirst} title="Previous service item">
                  ◀ Item
                </button>
                <button type="button" className="hymnal-presenter-btn" onClick={() => advanceQueue(1)} disabled={queueAtLast} title="Next service item">
                  Item ▶
                </button>
              </>
            )}
            <button
              type="button"
              className="hymnal-presenter-btn"
              onClick={copyRemoteLink}
              title={`Copy phone remote link (room ${roomCode})`}
            >
              {remoteCopied ? "✓ Remote link copied" : `📱 Remote (${roomCode || "…"})`}
            </button>
            <button
              type="button"
              className="hymnal-presenter-btn"
              onClick={toggleFullscreen}
              title="Toggle fullscreen"
            >
              ⛶ Fullscreen
            </button>
            <button
              type="button"
              className="hymnal-presenter-btn hymnal-presenter-exit"
              onClick={() => setViewMode("reading")}
            >
              Exit Presenter
            </button>
          </div>
        </div>

        <div
          className="hymnal-presenter-stage"
          ref={stageRef}
          onClick={() => {
            if (!chromeVisible) {
              showChrome();
              return;
            }
            if (presenterBlank) return;
            if (remoteSlide) { advanceQueue(1); return; }
            if (!isLastSlide) setPresenterVerse((prev) => Math.min(prev + 1, verses.length - 1));
            else if (remoteQueue) advanceQueue(1);
          }}
        >
          <div
            className={`hymnal-presenter-slide ${presenterBlank ? "is-blanked" : ""}`.trim()}
            ref={slideRef}
            aria-hidden={presenterBlank}
          >
            <div
              className={`hymnal-presenter-label ${!slideMode && verse && isRefrain(verse.label) ? "refrain" : ""}`.trim()}
            >
              {slideLabel}
            </div>
            <div
              className="hymnal-presenter-text"
              style={{ fontSize: `${fitSize}px` }}
            >
              {slideMode ? (remoteSlide?.kind === "countdown" ? (remoteSlide?.title ?? "") : (remoteSlide?.text ?? "")) : (verse?.text ?? "")}
            </div>
          </div>

          {countdownFullscreen && (
            <div className="presenter-countdown-overlay" aria-label={`Countdown ${countdownText}`}>
              <div className="presenter-countdown-label">{remoteCountdown?.label || "Countdown"}</div>
              <div className="presenter-countdown-time">{countdownText}</div>
              {presenterBlank && remoteSlide?.kind !== "countdown" && (
                <div className="presenter-countdown-label" style={{ opacity: 0.7 }}>⬛ Blank screen</div>
              )}
            </div>
          )}

          {alertActive && remoteAlert && (
            <div className="presenter-ticker" role="status" aria-label={`Announcement: ${remoteAlert.text}`}>
              <div className="presenter-ticker-track">{remoteAlert.text}&ensp;•&ensp;{remoteAlert.text}&ensp;•&ensp;</div>
            </div>
          )}
        </div>

        <div className="hymnal-presenter-bottom">
          <div className="hymnal-presenter-hymn-nav">
            <button
              type="button"
              className="hymnal-presenter-hymn-btn"
              onClick={() => stepHymn(-1)}
              disabled={!hasPrevHymn}
              aria-label="Previous hymn"
            >
              ← Hymn
            </button>
            <button
              type="button"
              className="hymnal-presenter-hymn-btn"
              onClick={() => stepHymn(1)}
              disabled={!hasNextHymn}
              aria-label="Next hymn"
            >
              Hymn →
            </button>
          </div>

          <div className="hymnal-presenter-slide-nav">
            <button
              type="button"
              className="hymnal-presenter-slide-btn"
              onClick={() => { if (slideMode) advanceQueue(-1); else if (remoteQueue && presenterVerse === 0) advanceQueue(-1); else setPresenterVerse((prev) => Math.max(prev - 1, 0)); }}
              disabled={slideMode ? queueAtFirst : (isFirstSlide && !(remoteQueue && !queueAtFirst))}
            >
              ← Previous
            </button>
            <span className="hymnal-presenter-progress">
              {slideMode
                ? (remoteQueue ? `Item ${remoteQueue.index + 1} of ${remoteQueue.items.length}` : "Verse slide")
                : `Slide ${Math.min(presenterVerse + 1, slideCount)} of ${slideCount}`}
            </span>
            <button
              type="button"
              className="hymnal-presenter-slide-btn"
              onClick={() => { if (slideMode) advanceQueue(1); else if (remoteQueue && isLastSlide) advanceQueue(1); else setPresenterVerse((prev) => Math.min(prev + 1, verses.length - 1)); }}
              disabled={slideMode ? queueAtLast : (isLastSlide && !(remoteQueue && !queueAtLast))}
            >
              Next →
            </button>
          </div>

          <div className="hymnal-presenter-bottom-spacer" aria-hidden="true" />
        </div>
      </div>
    );

    // Portal to <body> so the overlay is not trapped by the browser panel's
    // backdrop-filter/overflow containing block and can cover the site header.
    return typeof document === "undefined"
      ? overlay
      : createPortal(overlay, document.body);
  }

  return (
    <div className="bible-browser hymnal-browser" role="region" aria-label="SDA Hymnal">
      <div className="bible-browser-header hymnal-header">
        <h3>🎵 SDA Hymnal</h3>
        <div className="hymnal-header-right">
          <div className="hymnal-mode-switch" role="group" aria-label="Hymnal view mode">
            <button
              type="button"
              className={`hymnal-mode-btn ${viewMode === "reading" ? "active" : ""}`.trim()}
              aria-pressed={viewMode === "reading"}
              onClick={() => setViewMode("reading")}
            >
              Reading
            </button>
            <button
              type="button"
              className={`hymnal-mode-btn ${viewMode === "presenter" ? "active" : ""}`.trim()}
              aria-pressed={viewMode === "presenter"}
              onClick={enterPresenter}
            >
              Presenter
            </button>
          </div>
          <button
            type="button"
            className="clear-btn"
            onClick={() => onClose?.()}
            aria-label="Close hymnal"
            title="Close hymnal"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="bible-tabs hymnal-tabs" role="tablist" aria-label="Hymnal views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "browse"}
          className={`bible-tab ${activeTab === "browse" ? "active" : ""}`.trim()}
          onClick={() => {
            setActiveTab("browse");
            setSelectedHymn(null);
          }}
        >
          📑 Browse
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "search"}
          className={`bible-tab ${activeTab === "search" ? "active" : ""}`.trim()}
          onClick={() => {
            setActiveTab("search");
            setSelectedHymn(null);
          }}
        >
          🔍 Search
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "favorites"}
          className={`bible-tab ${activeTab === "favorites" ? "active" : ""}`.trim()}
          onClick={() => {
            setActiveTab("favorites");
            setSelectedHymn(null);
          }}
        >
          ★ Favorites
        </button>
      </div>

      <div className="bible-content hymnal-content">
        {loading && <div className="hymnal-status">Loading hymns…</div>}

        {!loading && loadError && <div className="hymnal-status hymnal-error">{loadError}</div>}

        {!loading && !loadError && activeTab === "browse" && (
          <div className="hymnal-browse">
            <div className="hymnal-layout">
              <div className={`hymnal-list-pane ${selected ? "hymnal-hide-mobile" : ""}`.trim()}>
                <div className="hymnal-section-row">
                  <label className="hymnal-section-label-text" htmlFor="hymnal-section-select">
                    Section
                  </label>
                  <select
                    id="hymnal-section-select"
                    className="bible-select hymnal-section-select"
                    value={selectedSection}
                    onChange={(e) => setSelectedSection(e.target.value)}
                  >
                    <option value="All">All sections</option>
                    {sections.map((section) => (
                      <option key={section} value={section}>
                        {section}
                      </option>
                    ))}
                  </select>
                  <span className="hymnal-count">{browseHymns.length} hymns</span>
                </div>

                <div className="hymnal-jump-row">
                  <label className="hymnal-jump-label" htmlFor="hymnal-jump-input">
                    Go to
                  </label>
                  <input
                    id="hymnal-jump-input"
                    className="hymnal-jump-input"
                    type="number"
                    min={1}
                    max={hymns.length}
                    inputMode="numeric"
                    placeholder="Hymn #"
                    value={jumpNumber}
                    onChange={(e) => setJumpNumber(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") jumpToHymn();
                    }}
                  />
                  <button
                    type="button"
                    className="hymnal-jump-btn"
                    onClick={jumpToHymn}
                    disabled={!jumpNumber.trim()}
                  >
                    Go
                  </button>
                </div>

                {recentHymns.length > 0 && (
                  <div className="hymnal-recent">
                    <span className="hymnal-recent-label">Recent</span>
                    <div className="hymnal-recent-list">
                      {recentHymns.map((hymn) => (
                        <button
                          key={hymn.number}
                          type="button"
                          className="hymnal-recent-chip"
                          onClick={() => selectHymnNumber(hymn.number)}
                          title={`${hymn.number} — ${hymn.title}`}
                        >
                          {hymn.number} · {hymn.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="hymnal-list" role="list">
                  {browseHymns.map((hymn) => (
                    <div key={hymn.number} role="listitem">
                      {renderListRow(hymn)}
                    </div>
                  ))}
                  {browseHymns.length === 0 && (
                    <p className="hymnal-hint">No hymns in this section.</p>
                  )}
                </div>
              </div>

              <div className={`hymnal-detail-pane ${selected ? "" : "hymnal-hide-mobile"}`.trim()}>
                {selected ? (
                  renderDetail(selected, "hymnal-back-mobile")
                ) : (
                  <div className="hymnal-placeholder">
                    <span className="hymnal-placeholder-icon">🎵</span>
                    <p>Select a hymn to read its lyrics.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {!loading && !loadError && activeTab === "search" && (
          <div className="hymnal-search">
            {selected ? (
              renderDetail(selected, "")
            ) : (
              <>
                <input
                  type="text"
                  className="search-input hymnal-search-input"
                  placeholder="Search by number, title, section, or lyrics…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search hymns"
                />
                {searchQuery.trim() ? (
                  <div className="hymnal-search-count">
                    {searchResults.length} {searchResults.length === 1 ? "result" : "results"}
                  </div>
                ) : (
                  <p className="hymnal-hint">
                    Search all {hymns.length} hymns by number, title, section, or lyric text.
                  </p>
                )}
                <div className="hymnal-results">
                  {searchResults.map((hymn) => (
                    <button
                      key={hymn.number}
                      type="button"
                      className="hymnal-result-item"
                      onClick={() => selectHymnNumber(hymn.number)}
                    >
                      <span className="hymnal-result-num">{hymn.number}</span>
                      <span className="hymnal-result-body">
                        <span className="hymnal-result-title">{hymn.title}</span>
                        <span className="hymnal-result-section">{hymn.section}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {!loading && !loadError && activeTab === "favorites" && (
          <div className="hymnal-favorites">
            {selected ? (
              renderDetail(selected, "")
            ) : favoriteHymns.length > 0 ? (
              <>
                <div className="hymnal-search-count">
                  {favoriteHymns.length} saved {favoriteHymns.length === 1 ? "hymn" : "hymns"}
                </div>
                <div className="hymnal-results">
                  {favoriteHymns.map((hymn) => (
                    <div key={hymn.number} className="hymnal-fav-item">
                      <button
                        type="button"
                        className="hymnal-fav-open"
                        onClick={() => selectHymnNumber(hymn.number)}
                      >
                        <span className="hymnal-result-num">{hymn.number}</span>
                        <span className="hymnal-result-body">
                          <span className="hymnal-result-title">{hymn.title}</span>
                          <span className="hymnal-result-section">{hymn.section}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="hymnal-fav-remove"
                        onClick={() => toggleFavorite(hymn.number)}
                        aria-label={`Remove hymn ${hymn.number} from favorites`}
                        title="Remove from favorites"
                      >
                        ★
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="hymnal-placeholder">
                <span className="hymnal-placeholder-icon">☆</span>
                <p>No favorites yet. Open a hymn and tap ☆ Favorite to save it.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
