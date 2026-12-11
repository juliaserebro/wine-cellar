import { useState } from "react";
import type { Verdict, Wine } from "./types";
import { describeTaste, publishShareCopy, type TastePortrait } from "./data";
import { tasteProfile, tasteStats } from "./taste";
import { errMsg } from "./errors";
import { VERDICT_INFO, VERDICT_ORDER } from "./types";
import { WineRow } from "./ui";
import { WINE } from "./brand";

const newestFirst = (a: Wine, b: Wine) => (b.consumed_date ?? "").localeCompare(a.consumed_date ?? "");

/** Your own corner: how your ratings add up so far. The full taste profile comes later. */
export function Mine({ wines, open, footer, canShare }: { wines: Wine[]; open: (w: Wine) => void; footer?: React.ReactNode; canShare?: boolean }) {
  const [showAll, setShowAll] = useState(false);
  const [filter, setFilter] = useState<Verdict | "all">("all");
  const [q, setQ] = useState("");
  const rated = wines.filter((w) => (w.status === "drunk" || w.status === "tasted") && w.verdict).sort(newestFirst);
  const loved = rated.filter((w) => w.verdict === "wow" || w.verdict === "loved");
  const counts = Object.fromEntries(VERDICT_ORDER.map((v) => [v, rated.filter((w) => w.verdict === v).length]));
  // The words you tap most on wines you loved. Recomputed from your ratings every time.
  const tally = new Map<string, number>();
  for (const w of loved) for (const word of w.words ?? []) tally.set(word, (tally.get(word) ?? 0) + 1);
  const topWords = [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);

  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = rated
    .filter((w) => filter === "all" || w.verdict === filter)
    .filter((w) => {
      if (!terms.length) return true;
      const hay = [w.producer, w.wine_name, w.vintage, w.region, w.country, w.consumed_where, w.consumed_date, w.note, ...(w.grapes ?? []), ...(w.words ?? [])].join(" ").toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  const limited = showAll || terms.length ? shown : shown.slice(0, 20);

  return (
    <section>
      {/* The logo's W turned upside down, in wine red, becomes the M: wine becomes mine. */}
      <h1 className="mine-title" aria-label="Mine"><span className="flip-w" style={{ color: WINE }} aria-hidden>W</span><span aria-hidden>ine</span></h1>
      <p className="subtitle">Your taste, built from how wines felt to you.</p>
      {rated.length === 0 ? (
        <p className="calm">Nothing rated yet. When you tap Drank it on a bottle, or add a wine you tasted somewhere, pick how it felt. Your favourites and patterns show up here.</p>
      ) : (
        <>
          {rated.length >= 10 && <TasteSection wines={wines} rated={rated.length} />}
          {topWords.length > 0 && (
            <>
              <h2 className="group-head">What you love in a wine</h2>
              <div className="word-list">{topWords.map(([w, n]) => <span key={w} className="word">{w}{n > 1 ? ` ×${n}` : ""}</span>)}</div>
            </>
          )}
          <h2 className="group-head">Your wines <span className="count">{shown.length}</span></h2>
          <div className="verdict-counts">
            {VERDICT_ORDER.map((v) => (
              <button key={v} type="button" className={`vc ${filter === v ? "on" : ""}`} onClick={() => { setFilter(filter === v ? "all" : v); setShowAll(false); }}>
                <div className="vc-n" style={{ color: VERDICT_INFO[v].color }}>{counts[v]}</div>
                <div className="vc-l">{VERDICT_INFO[v].label}</div>
              </button>
            ))}
          </div>
          <input className="mine-search" type="search" placeholder="Search wine, grape, place, year" value={q} onChange={(e) => setQ(e.target.value)} />
          {shown.length === 0 && <p className="muted">Nothing matches.</p>}
          {limited.map((w) => <WineRow key={w.id} wine={w} onOpen={() => open(w)} />)}
          {limited.length < shown.length && <button className="link" onClick={() => setShowAll(true)}>Show all {shown.length}</button>}
          {rated.length < 10 && <p className="muted small footnote">After about 10 rated wines, WINOW can start spotting patterns in your taste.</p>}
        </>
      )}
      {canShare && <ShareCopy wines={wines} />}
      {footer}
    </section>
  );
}

const COLOR_TINT: Record<string, string> = { white: "#e8d9a8", red: "#7b1e34", rose: "#e6a3ad", sparkling: "#cfc6a0", orange: "#d9893d", sweet: "#c79a3a" };
const PORTRAIT_KEY = "winow-taste-portrait";

/** Your taste: colours, grapes and places you love, plus Claude's short portrait over the years. */
function TasteSection({ wines, rated }: { wines: Wine[]; rated: number }) {
  const stats = tasteStats(wines);
  const [saved, setSaved] = useState<{ n: number; data: TastePortrait } | null>(() => {
    try { return JSON.parse(localStorage.getItem(PORTRAIT_KEY) ?? "null"); } catch { return null; }
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function describe() {
    setBusy(true); setErr(null);
    try {
      const data = await describeTaste(tasteProfile(wines, 250));
      const next = { n: rated, data };
      localStorage.setItem(PORTRAIT_KEY, JSON.stringify(next));
      setSaved(next);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  const p = saved?.data;
  return (
    <>
      <h2 className="group-head">Your taste</h2>
      {stats.colors.length > 0 && (
        <div className="color-bar" aria-label={stats.colors.map((c) => `${c.label} ${c.pct}%`).join(", ")}>
          {stats.colors.map((c) => <span key={c.key} style={{ flex: c.n, background: COLOR_TINT[c.key] ?? "#999" }} />)}
        </div>
      )}
      {stats.colors.length > 0 && <p className="small muted color-legend">{stats.colors.map((c) => `${c.label} ${c.pct}%`).join(" · ")}</p>}
      {stats.grapes.length > 0 && <div className="word-list">{stats.grapes.map(([g, n]) => <span key={g} className="word">{g} ×{n}</span>)}</div>}
      {stats.places.length > 0 && <div className="word-list">{stats.places.map(([c, n]) => <span key={c} className="word">{c} ×{n}</span>)}</div>}

      {p ? (
        <div className="portrait">
          <p className="portrait-text">{p.portrait}</p>
          {p.keeps_loving.length > 0 && (<><div className="word-title">Always</div><ul>{p.keeps_loving.map((l) => <li key={l}>{l}</li>)}</ul></>)}
          {p.lately && (<><div className="word-title">Lately</div><p>{p.lately}</p></>)}
          {p.change && (<><div className="word-title">How it changed</div><p>{p.change}</p></>)}
          {p.try_next.length > 0 && (<><div className="word-title">Try next</div><ul>{p.try_next.map((t) => <li key={t.wine}><strong>{t.wine}.</strong> {t.why}</li>)}</ul></>)}
          {saved && saved.n !== rated && <button className="link" onClick={describe} disabled={busy}>{busy ? "Updating…" : "Update"}</button>}
        </div>
      ) : (
        <button className="secondary portrait-btn" onClick={describe} disabled={busy}>{busy ? "Reading your wines…" : "Describe my taste"}</button>
      )}
      {err && <p className="error">{err}</p>}
    </>
  );
}

/** Refreshes the show-around copy. Just the button: the link lives outside the app. */
function ShareCopy({ wines }: { wines: Wine[] }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  async function update() {
    setBusy(true); setMsg(null); setDone(0);
    try { await publishShareCopy(wines, setDone); setMsg("Updated."); }
    catch (e) { setMsg(`Couldn't update: ${errMsg(e)}`); }
    finally { setBusy(false); }
  }
  return (
    <div className="share-box">
      <button className="link" onClick={update} disabled={busy}>{busy ? `Updating… ${done}/${wines.length}` : "Update the share copy"}</button>
      {msg && <span className="muted small"> {msg}</span>}
    </div>
  );
}
