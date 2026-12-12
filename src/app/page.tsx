"use client";

import { useState, useEffect } from "react";
import BibleBrowser from "./components/BibleBrowser";
import HymnalBrowser from "./components/HymnalBrowser";
import ChurchOffice from "./components/ChurchOffice";
import ServiceOrderPanel from "./components/ServiceOrderPanel";
import NotificationButton from "./components/NotificationButton";

// The AI content generator was removed in Phase 8; its localStorage keys are
// cleared on first load of the hub so stale drafts/templates/history do not
// linger. (Hymnal/Bible favorites use different keys and are untouched.)
const GENERATOR_STORAGE_KEYS = [
  "sda-content-draft",
  "sda-content-templates",
  "sda-content-history",
  "sda-content-favorites",
];

const DARK_MODE_KEY = "sda-content-darkMode";

interface VerseOfDay { reference: string; text: string }

export default function Home() {
  const [showBibleBrowser, setShowBibleBrowser] = useState(false);
  const [showHymnal, setShowHymnal] = useState(false);
  const [showChurchOffice, setShowChurchOffice] = useState(false);
  const [showServiceOrder, setShowServiceOrder] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [votd, setVotd] = useState<VerseOfDay | null>(null);

  // Clear orphaned generator storage (drafts/templates/history left behind
  // by the removed Create workspace).
  useEffect(() => {
    try {
      GENERATOR_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
    } catch { /* storage unavailable */ }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DARK_MODE_KEY);
      if (saved) setDarkMode(JSON.parse(saved));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    try { localStorage.setItem(DARK_MODE_KEY, JSON.stringify(darkMode)); } catch { /* ignore */ }
    if (darkMode) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, [darkMode]);

  // Deep link: /?hymn=108 or /?hymn=108&present=1 opens the hymnal directly
  // (the hymnal itself reads hymn/present/room params). ?room= is consumed
  // by the hymnal/remote/stage pages.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("hymn") || params.get("present")) {
      setShowHymnal(true);
    }
  }, []);

  // Verse of the day (same date-seeded selection as before; resolved via
  // /api/bible, which the service worker caches for offline use).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const today = new Date();
        const dayOfYear = Math.floor(
          (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000
        );
        const popularVerses = [
          { ref: "john 3:16", reference: "John 3:16" },
          { ref: "psalms 23:1", reference: "Psalm 23:1" },
          { ref: "proverbs 3:5", reference: "Proverbs 3:5" },
          { ref: "romans 8:28", reference: "Romans 8:28" },
          { ref: "philippians 4:13", reference: "Philippians 4:13" },
          { ref: "psalms 119:105", reference: "Psalm 119:105" },
          { ref: "genesis 1:1", reference: "Genesis 1:1" },
          { ref: "hebrews 11:1", reference: "Hebrews 11:1" },
          { ref: "2 timothy 3:16", reference: "2 Timothy 3:16" },
          { ref: "isaiah 40:31", reference: "Isaiah 40:31" },
          { ref: "john 14:6", reference: "John 14:6" },
          { ref: "matthew 6:33", reference: "Matthew 6:33" },
          { ref: "1 corinthians 13:13", reference: "1 Corinthians 13:13" },
          { ref: "matthew 28:19", reference: "Matthew 28:19" },
          { ref: "acts 1:8", reference: "Acts 1:8" },
          { ref: "joshua 1:8", reference: "Joshua 1:8" },
        ];
        const verse = popularVerses[dayOfYear % popularVerses.length];
        const parts = verse.ref.split(" ");
        const chapterVerse = parts.pop() || "";
        const bookPart = parts.join(" ");
        const [chapter, verseNum] = chapterVerse.split(":");
        const res = await fetch(
          `/api/bible?action=verse&book=${encodeURIComponent(bookPart)}&chapter=${chapter}&verse=${verseNum}`
        );
        const data = await res.json().catch(() => ({}));
        if (!cancelled && data.reference && data.text) {
          setVotd({ reference: data.reference, text: data.text });
        }
      } catch {
        /* offline without cache or API down — the card simply doesn't render */
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const cards: { icon: string; title: string; text: string; cta: string; featured?: boolean; action: () => void }[] = [
    {
      icon: "🎵",
      title: "SDA Hymnal",
      text: "695 hymns with search and favorites — reading view plus full-screen presenter mode with a phone remote.",
      cta: "Open hymnal →",
      featured: true,
      action: () => setShowHymnal(true),
    },
    {
      icon: "📖",
      title: "Bible Browser",
      text: "Read and search Scripture, and present any verse straight onto the projector screen.",
      cta: "Open Bible →",
      action: () => setShowBibleBrowser(true),
    },
    {
      icon: "📋",
      title: "Service Order",
      text: "Build the Sabbath run-sheet — hymns, scripture and countdowns — then print the bulletin or present it in order.",
      cta: "Plan the service →",
      action: () => setShowServiceOrder(true),
    },
    {
      icon: "🏛️",
      title: "Church Office",
      text: "Members registry, tithes & stewardship, Sabbath School, quarterly returns and announcement pushes.",
      cta: "Open Church Office →",
      action: () => setShowChurchOffice(true),
    },
  ];

  return (
    <div className="app-wrapper">
      <header>
        <div className="container header-content">
          <div className="logo">
            <span className="logo-icon" aria-hidden="true">✝</span>
            <div>
              <h1>SDA Church Hub</h1>
              <p className="logo-subtitle">Seventh-day Adventist Church</p>
            </div>
          </div>
          <div className="header-actions">
            <div className="header-group">
              <button
                className={`header-btn-simple ${showBibleBrowser ? "active" : ""}`.trim()}
                onClick={() => setShowBibleBrowser(!showBibleBrowser)}
                aria-expanded={showBibleBrowser}
              >
                Bible
              </button>
              <button
                className={`header-btn-simple ${showHymnal ? "active" : ""}`.trim()}
                onClick={() => setShowHymnal(!showHymnal)}
                title="Open SDA Hymnal"
                aria-expanded={showHymnal}
              >
                Hymnal
              </button>
              <button
                className={`header-btn-simple ${showChurchOffice ? "active" : ""}`.trim()}
                onClick={() => setShowChurchOffice(!showChurchOffice)}
                title="Open Church Office"
                aria-expanded={showChurchOffice}
              >
                🏛️ Church Office
              </button>
              <button
                className={`header-btn-simple ${showServiceOrder ? "active" : ""}`.trim()}
                onClick={() => setShowServiceOrder(!showServiceOrder)}
                title="Sabbath service run-sheet"
                aria-expanded={showServiceOrder}
              >
                📋 Service Order
              </button>
              <NotificationButton />
              <button
                className="dark-mode-toggle"
                onClick={() => setDarkMode(!darkMode)}
                title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                aria-pressed={darkMode}
              >
                {darkMode ? "☀️" : "🌙"}
              </button>
            </div>
          </div>
        </div>
      </header>

      {showBibleBrowser && (
        <BibleBrowser onClose={() => setShowBibleBrowser(false)} />
      )}

      {showHymnal && (
        <HymnalBrowser onClose={() => setShowHymnal(false)} />
      )}

      {showServiceOrder && (
        <ServiceOrderPanel onClose={() => setShowServiceOrder(false)} />
      )}

      {showChurchOffice && (
        <ChurchOffice onClose={() => setShowChurchOffice(false)} />
      )}

      <main className="container app-main">
        <section className="hub-hero" aria-label="Sabbath worship hub">
          <div className="hub-hero-inner">
            <div className="hub-hero-copy">
              <span className="eyebrow hub-eyebrow">Sabbath worship hub</span>
              <h2>Hymnal, Bible &amp; service tools for <em>Sabbath worship</em></h2>
              <p>Everything your church team needs on a Sabbath morning — the hymnal with presenter, the Bible, the service run-sheet, and the church office — in one place.</p>
              <div className="hub-hero-actions">
                <button type="button" className="hub-primary-btn" onClick={() => setShowHymnal(true)}>🎵 Open the hymnal</button>
                <button type="button" className="hub-ghost-btn" onClick={() => setShowServiceOrder(true)}>📋 Plan the service</button>
              </div>
              <div className="page-heading-meta hub-hero-meta" aria-label="Hub resources">
                <span>695 hymns</span>
                <span>Bible browser</span>
                <span>Presenter + remote</span>
              </div>
            </div>
            {votd && (
              <aside className="hub-votd" aria-label="Verse of the day">
                <span className="eyebrow hub-eyebrow">Verse of the day</span>
                <p className="votd-ref">{votd.reference.charAt(0).toUpperCase() + votd.reference.slice(1)}</p>
                <p className="votd-text">&ldquo;{votd.text}&rdquo;</p>
              </aside>
            )}
          </div>
        </section>

        <section className="hub-grid" aria-label="Launch tools">
          {cards.map((card, i) => (
            <button key={card.title} type="button" className={`hub-card${card.featured ? " featured" : ""}`} onClick={card.action} style={{ animationDelay: `${i * 70}ms` }}>
              <span className="hub-card-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <span className="hub-card-icon" aria-hidden="true">{card.icon}</span>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
              <span className="hub-card-cta">{card.cta}</span>
            </button>
          ))}
          <a className="hub-card" href="/presenter-remote" style={{ animationDelay: "280ms" }}>
            <span className="hub-card-num" aria-hidden="true">05</span>
            <span className="hub-card-icon" aria-hidden="true">📱</span>
            <h3>Presenter Remote</h3>
            <p>Phone remote for the projector screen — verses, next items, alerts and countdowns.</p>
            <span className="hub-card-cta">Open remote →</span>
          </a>
          <a className="hub-card" href="/presenter-stage" style={{ animationDelay: "350ms" }}>
            <span className="hub-card-num" aria-hidden="true">06</span>
            <span className="hub-card-icon" aria-hidden="true">🎤</span>
            <h3>Stage Display</h3>
            <p>Song-leader view: now playing, next verse and next item at a glance.</p>
            <span className="hub-card-cta">Open stage display →</span>
          </a>
        </section>

        <footer className="hub-footer">
          &ldquo;Remember the Sabbath day, to keep it holy.&rdquo; — Exodus 20:8 · SDA Church Hub
        </footer>
      </main>
    </div>
  );
}
