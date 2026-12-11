import { useState } from "react";
import type { Wine } from "./types";
import { publishShareCopy } from "./data";
import { errMsg } from "./errors";
import { VERDICT_INFO, VERDICT_ORDER } from "./types";
import { WineRow } from "./ui";
import { WINE } from "./brand";

const newestFirst = (a: Wine, b: Wine) => (b.consumed_date ?? "").localeCompare(a.consumed_date ?? "");

/** Your own corner: how your ratings add up so far. The full taste profile comes later. */
export function Mine({ wines, open, footer, canShare }: { wines: Wine[]; open: (w: Wine) => void; footer?: React.ReactNode; canShare?: boolean }) {
  const [showAll, setShowAll] = useState(false);
  const rated = wines.filter((w) => (w.status === "drunk" || w.status === "tasted") && w.verdict).sort(newestFirst);
  const loved = rated.filter((w) => w.verdict === "wow" || w.verdict === "loved");
  const counts = Object.fromEntries(VERDICT_ORDER.map((v) => [v, rated.filter((w) => w.verdict === v).length]));
  // The words you tap most on wines you loved.
  const tally = new Map<string, number>();
  for (const w of loved) for (const word of w.words ?? []) tally.set(word, (tally.get(word) ?? 0) + 1);
  const topWords = [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);

  return (
    <section>
      {/* The logo's W turned upside down, in wine red, becomes the M: wine becomes mine. */}
      <h1 className="mine-title" aria-label="Mine"><span className="flip-w" style={{ color: WINE }} aria-hidden>W</span><span aria-hidden>ine</span></h1>
      <p className="subtitle">Your taste, built from how wines felt to you.</p>
      {rated.length === 0 ? (
        <p className="calm">Nothing rated yet. When you tap Drank it on a bottle, or add a wine you tasted somewhere, pick how it felt. Your favourites and patterns show up here.</p>
      ) : (
        <>
          <div className="verdict-counts">
            {VERDICT_ORDER.map((v) => (
              <div key={v} className="vc">
                <div className="vc-n" style={{ color: VERDICT_INFO[v].color }}>{counts[v]}</div>
                <div className="vc-l">{VERDICT_INFO[v].label}</div>
              </div>
            ))}
          </div>
          {topWords.length > 0 && (
            <>
              <h2 className="group-head">What you love in a wine</h2>
              <div className="word-list">{topWords.map(([w, n]) => <span key={w} className="word">{w}{n > 1 ? ` ×${n}` : ""}</span>)}</div>
            </>
          )}
          {loved.length > 0 && (
            <>
              <h2 className="group-head">Wow and Loved <span className="count">{loved.length}</span></h2>
              {(showAll ? loved : loved.slice(0, 20)).map((w) => <WineRow key={w.id} wine={w} onOpen={() => open(w)} />)}
              {!showAll && loved.length > 20 && <button className="link" onClick={() => setShowAll(true)}>Show all {loved.length}</button>}
            </>
          )}
          {rated.length < 10 && <p className="muted small footnote">After about 10 rated wines, WINOW can start spotting patterns in your taste.</p>}
        </>
      )}
      {canShare && <ShareCopy wines={wines} />}
      {footer}
    </section>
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
