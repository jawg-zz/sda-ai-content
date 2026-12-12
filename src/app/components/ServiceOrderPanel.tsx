"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ServiceOrder, ServiceOrderItem } from "@/lib/office-types";
import { resolvePresenterRoom } from "@/lib/presenter";

interface HymnLite { number: number; title: string }

function bulletinText(order: ServiceOrder): string {
  const lines: string[] = [];
  lines.push("SEVENTH-DAY ADVENTIST CHURCH");
  lines.push(order.title || "Sabbath Service Order");
  if (order.sabbathDate) lines.push(`Sabbath, ${order.sabbathDate}`);
  lines.push("");
  order.items.forEach((item, i) => {
    const n = i + 1;
    if (item.kind === "hymn") {
      lines.push(`${n}. Hymn #${item.hymnNumber ?? "?"} — ${item.title.replace(/^#?\d+\s*—?\s*/, "")}`);
    } else if (item.kind === "countdown") {
      lines.push(`${n}. Countdown — ${item.minutes ?? 5} min (${item.title})`);
    } else if (item.kind === "scripture") {
      lines.push(`${n}. Scripture Reading — ${item.verseRef || item.scriptureRef || item.title}`);
      if (item.verseText) lines.push(`   "${item.verseText}"`);
    } else {
      lines.push(`${n}. ${item.title}`);
    }
    if (item.notes) lines.push(`   (${item.notes})`);
  });
  lines.push("");
  lines.push("“I was glad when they said unto me, Let us go into the house of the LORD.” — Psalm 122:1");
  return lines.join("\n");
}

export default function ServiceOrderPanel({ onClose }: { onClose?: () => void }) {
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [current, setCurrent] = useState<ServiceOrder | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [canWrite, setCanWrite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [hymnMap, setHymnMap] = useState<Map<number, string>>(new Map());
  const [hymnJump, setHymnJump] = useState("");
  const [scBook, setScBook] = useState("John");
  const [scChapter, setScChapter] = useState("3");
  const [scVerse, setScVerse] = useState("16");
  const [textTitle, setTextTitle] = useState("");
  const [cdMinutes, setCdMinutes] = useState("5");
  const [cdLabel, setCdLabel] = useState("Song service");
  const [textNotes, setTextNotes] = useState("");
  const idCounter = useRef(0);

  const api = useCallback(async (path: string, opts?: RequestInit) => {
    const res = await fetch(path, { credentials: "same-origin", headers: { "Content-Type": "application/json" }, ...opts });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }, []);

  const loadOrders = useCallback(async () => {
    try {
      const [list, me] = await Promise.all([
        api("/api/office/service-orders"),
        api("/api/office/auth/me").catch(() => null),
      ]);
      setOrders(list.serviceOrders || []);
      setSignedOut(false);
      if (me?.permissions) setCanWrite(!!me.permissions.serviceOrders);
      setCurrent((prev) => prev ?? (list.serviceOrders?.[0] ?? null));
    } catch {
      setSignedOut(true);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { void loadOrders(); }, [loadOrders]);

  useEffect(() => {
    fetch("/hymns.json")
      .then((r) => r.json())
      .then((d: HymnLite[]) => setHymnMap(new Map((Array.isArray(d) ? d : []).map((h) => [h.number, h.title]))))
      .catch(() => { /* hymn validation unavailable; numbers still accepted by API */ });
  }, []);

  const newItemId = () => `item-${Date.now()}-${++idCounter.current}`;
  const patchCurrent = (patch: Partial<ServiceOrder>) => setCurrent((c) => (c ? { ...c, ...patch } : c));
  const patchItems = (items: ServiceOrderItem[]) => patchCurrent({ items });

  const moveItem = (idx: number, dir: -1 | 1) => {
    if (!current) return;
    const items = [...current.items];
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    [items[idx], items[target]] = [items[target], items[idx]];
    patchItems(items);
  };

  const addHymn = () => {
    const n = parseInt(hymnJump, 10);
    if (!Number.isFinite(n) || n <= 0) { setMsg("Enter a hymn number."); return; }
    if (hymnMap.size > 0 && !hymnMap.has(n)) { setMsg(`Hymn #${n} was not found in the hymnal.`); return; }
    const title = hymnMap.get(n) || `Hymn #${n}`;
    patchItems([...(current?.items || []), { id: newItemId(), kind: "hymn", title, hymnNumber: n }]);
    setHymnJump("");
    setMsg("");
  };

  const addScripture = async () => {
    setMsg("");
    try {
      const url = `/api/bible?action=verse&book=${encodeURIComponent(scBook)}&chapter=${encodeURIComponent(scChapter)}&verse=${encodeURIComponent(scVerse)}`;
      const res = await fetch(url);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.text) { setMsg(data.error || "Verse not found — check book/chapter/verse."); return; }
      const ref = data.reference || `${scBook} ${scChapter}:${scVerse}`;
      patchItems([...(current?.items || []), {
        id: newItemId(), kind: "scripture", title: ref,
        scriptureRef: ref, verseRef: data.reference || ref, verseText: data.text,
      }]);
    } catch { setMsg("Could not reach the Bible service."); }
  };

  const addText = () => {
    if (!textTitle.trim()) { setMsg("Give the item a title (e.g. Welcome, Offering)."); return; }
    patchItems([...(current?.items || []), { id: newItemId(), kind: "text", title: textTitle.trim(), notes: textNotes.trim() || undefined }]);
    setTextTitle(""); setTextNotes(""); setMsg("");
  };

  const addCountdown = () => {
    const m = parseFloat(cdMinutes);
    if (!Number.isFinite(m) || m <= 0) { setMsg("Enter countdown length in minutes (e.g. 5)."); return; }
    const label = cdLabel.trim() || "Countdown";
    patchItems([...(current?.items || []), { id: newItemId(), kind: "countdown", title: label, minutes: m }]);
    setMsg("");
  };

  const save = async () => {
    if (!current) return;
    setMsg("");
    try {
      const body = JSON.stringify({ title: current.title, sabbathDate: current.sabbathDate, items: current.items });
      const data = current.id
        ? await api(`/api/office/service-orders/${current.id}`, { method: "PUT", body })
        : await api("/api/office/service-orders", { method: "POST", body });
      setCurrent(data.serviceOrder);
      await loadOrders();
      setMsg("Saved ✓");
    } catch (err) { setMsg(err instanceof Error ? err.message : "Save failed"); }
  };

  const remove = async () => {
    if (!current?.id) return;
    if (!confirm(`Delete “${current.title}”?`)) return;
    try {
      await api(`/api/office/service-orders/${current.id}`, { method: "DELETE" });
      setCurrent(null);
      await loadOrders();
      setMsg("Deleted");
    } catch (err) { setMsg(err instanceof Error ? err.message : "Delete failed"); }
  };

  const newOrder = () => {
    setCurrent({ id: "", title: "Sabbath Service", sabbathDate: new Date().toISOString().slice(0, 10), items: [], createdAt: "", updatedAt: "" });
    setMsg("");
  };

  const copyBulletin = async () => {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(bulletinText(current));
      setMsg("Bulletin copied ✓");
    } catch { setMsg("Copy blocked by browser — use Download instead."); }
  };

  const downloadBulletin = () => {
    if (!current) return;
    const blob = new Blob([bulletinText(current)], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `service-order-${current.sabbathDate || "sabbath"}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const present = async () => {
    if (!current) return;
    setMsg("");
    try {
      const res = await fetch("/api/presenter/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room: resolvePresenterRoom(),
          presenting: true,
          queue: { orderId: current.id || "draft", orderTitle: current.title, index: 0, items: current.items },
          queueIndex: 0,
        }),
      });
      setMsg(res.ok ? "Sent to presenter ✓ — use Next item / arrow keys to advance" : "Presenter unreachable");
    } catch { setMsg("Presenter unreachable"); }
  };

  return (
    <div className="church-office-modal" role="dialog" aria-label="Service Order">
      <div className="office-container">
        <div className="office-header">
          <div className="office-title-wrap">
            <span className="office-badge-icon">📋</span>
            <div>
              <div className="office-subheading">Sabbath Run-Sheet</div>
              <h2 className="office-title">Service Order</h2>
            </div>
          </div>
          <button type="button" className="clear-btn" onClick={onClose} aria-label="Close service order">✕</button>
        </div>

        {loading ? <p className="office-empty-cell">Loading service orders…</p>
          : signedOut ? (
            <p className="office-empty-cell">
              Sign in via <strong>🏛️ Church Office</strong> to view and edit service orders.
              {msg && <span> {msg}</span>}
            </p>
          ) : (
            <>
              <div className="office-panel-toolbar">
                <select
                  className="office-select"
                  aria-label="Choose service order"
                  value={current?.id || ""}
                  onChange={(e) => {
                    const found = orders.find((o) => o.id === e.target.value);
                    if (found) setCurrent(found);
                  }}
                >
                  <option value="" disabled>Choose an order…</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>{o.sabbathDate} — {o.title} ({o.items.length} items)</option>
                  ))}
                </select>
                {canWrite && <button type="button" className="office-secondary-btn" onClick={newOrder}>+ New order</button>}
                {!canWrite && <span>Read-only for your role — editing/saving needs admin, pastor, clerk or elder.</span>}
              </div>

              {current ? (
                <>
                  <div className="office-panel-toolbar">
                    <input type="text" className="office-input" aria-label="Order title" placeholder="Order title"
                      value={current.title} disabled={!canWrite}
                      onChange={(e) => patchCurrent({ title: e.target.value })} />
                    <input type="date" className="office-input" aria-label="Sabbath date"
                      value={current.sabbathDate} disabled={!canWrite}
                      onChange={(e) => patchCurrent({ sabbathDate: e.target.value })} />
                    {canWrite && <button type="button" className="office-primary-btn" onClick={() => void save()}>Save order</button>}
                    {canWrite && current.id && <button type="button" className="office-secondary-btn" onClick={() => void remove()}>Delete</button>}
                  </div>

                  <ol style={{ display: "grid", gap: 6, margin: "10px 0", paddingLeft: 22 }}>
                    {current.items.map((item, i) => (
                      <li key={item.id} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <strong style={{ minWidth: 92 }}>{item.kind === "hymn" ? `🎵 Hymn #${item.hymnNumber}` : item.kind === "scripture" ? "📖 Scripture" : item.kind === "countdown" ? `⏳ ${item.minutes ?? 5} min` : "📄 Item"}</strong>
                        <span>{item.title}{item.kind === "scripture" && item.verseText ? ` — “${item.verseText.slice(0, 80)}${item.verseText.length > 80 ? "…" : ""}”` : ""}</span>
                        {item.notes && <span style={{ opacity: 0.75 }}>({item.notes})</span>}
                        {canWrite && (
                          <span style={{ display: "inline-flex", gap: 4, marginLeft: "auto" }}>
                            <button type="button" className="office-secondary-btn" aria-label={`Move item ${i + 1} up`} disabled={i === 0} onClick={() => moveItem(i, -1)}>↑</button>
                            <button type="button" className="office-secondary-btn" aria-label={`Move item ${i + 1} down`} disabled={i === current.items.length - 1} onClick={() => moveItem(i, 1)}>↓</button>
                            <button type="button" className="office-secondary-btn" aria-label={`Remove item ${i + 1}`}
                              onClick={() => patchItems(current.items.filter((_, j) => j !== i))}>✕</button>
                          </span>
                        )}
                      </li>
                    ))}
                    {current.items.length === 0 && <li className="office-empty-cell">No items yet — add hymns, scripture and programme items below.</li>}
                  </ol>

                  {canWrite && (
                    <>
                      <div className="office-panel-toolbar" aria-label="Add hymn">
                        <span>🎵 Hymn #</span>
                        <input type="number" min={1} className="office-input" placeholder="e.g. 108" value={hymnJump}
                          onChange={(e) => setHymnJump(e.target.value)} aria-label="Hymn number" style={{ maxWidth: 110 }} />
                        <button type="button" className="office-secondary-btn" onClick={addHymn}>Add hymn</button>
                      </div>
                      <div className="office-panel-toolbar" aria-label="Add scripture">
                        <span>📖</span>
                        <input type="text" className="office-input" placeholder="Book" value={scBook} onChange={(e) => setScBook(e.target.value)} aria-label="Bible book" style={{ maxWidth: 130 }} />
                        <input type="number" min={1} className="office-input" placeholder="Ch" value={scChapter} onChange={(e) => setScChapter(e.target.value)} aria-label="Chapter" style={{ maxWidth: 80 }} />
                        <input type="number" min={1} className="office-input" placeholder="Verse" value={scVerse} onChange={(e) => setScVerse(e.target.value)} aria-label="Verse" style={{ maxWidth: 80 }} />
                        <button type="button" className="office-secondary-btn" onClick={() => void addScripture()}>Fetch &amp; add verse</button>
                      </div>
                      <div className="office-panel-toolbar" aria-label="Add countdown">
                        <span>⏳</span>
                        <input type="number" min={0.1} step={0.5} className="office-input" placeholder="Minutes" value={cdMinutes}
                          onChange={(e) => setCdMinutes(e.target.value)} aria-label="Countdown minutes" style={{ maxWidth: 100 }} />
                        <input type="text" className="office-input" placeholder="Label (e.g. Song service)" value={cdLabel}
                          onChange={(e) => setCdLabel(e.target.value)} aria-label="Countdown label" />
                        <button type="button" className="office-secondary-btn" onClick={addCountdown}>Add countdown</button>
                      </div>
                      <div className="office-panel-toolbar" aria-label="Add text item">
                        <span>📄</span>
                        <input type="text" className="office-input" placeholder="e.g. Welcome & Notices" value={textTitle} onChange={(e) => setTextTitle(e.target.value)} aria-label="Item title" />
                        <input type="text" className="office-input" placeholder="Notes (optional)" value={textNotes} onChange={(e) => setTextNotes(e.target.value)} aria-label="Item notes" />
                        <button type="button" className="office-secondary-btn" onClick={addText}>Add item</button>
                      </div>
                    </>
                  )}

                  <div className="office-panel-toolbar" aria-label="Order outputs">
                    <button type="button" className="office-secondary-btn" onClick={() => void copyBulletin()}>📋 Copy bulletin text</button>
                    <button type="button" className="office-secondary-btn" onClick={downloadBulletin}>⬇ Download .txt</button>
                    <button type="button" className="office-primary-btn" onClick={() => void present()} disabled={!current.items.length}>📺 Present order</button>
                    {msg && <span role="status">{msg}</span>}
                  </div>
                </>
              ) : (
                <p className="office-empty-cell">No service orders yet.{canWrite ? " Create one with + New order." : ""} {msg}</p>
              )}
            </>
          )}
      </div>
    </div>
  );
}
