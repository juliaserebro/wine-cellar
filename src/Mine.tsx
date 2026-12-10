import { useState } from "react";
import type { Wine } from "./types";
import { publishShareCopy, shareLink } from "./data";
import { errMsg } from "./errors";
import { VERDICT_INFO, VERDICT_ORDER } from "./types";
import { WineRow } from "./ui";
import { WINE } from "./brand";

const newestFirst = (a: Wine, b: Wine) => (b.consumed_date ?? "").localeCompare(a.consumed_date ?? "");

/** Your own corner: how your ratings add up so far. The full taste profile comes later. */
export function Mine({ wines, open, footer, canShare }: { wines: Wine[]; open: (w: Wine) => void; footer?: React.ReactNode; canShare?: boolean }) {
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
              {loved.slice(0, 20).map((w) => <WineRow key={w.id} wine={w} onOpen={() => open(w)} />)}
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

/** Publishes the show-around copy and offers the link. */
function ShareCopy({ wines }: { wines: Wine[] }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const link = shareLink();
  const [msg, setMsg] = useState<string | null>(null);
  async function update() {
    setBusy(true); setMsg(null); setDone(0);
    try { await publishShareCopy(wines, setDone); setMsg("Share copy updated. Send the link whenever you like."); }
    catch (e) { setMsg(`Couldn't update the share copy: ${errMsg(e)}`); }
    finally { setBusy(false); }
  }
  async function send() {
    if (navigator.share) { try { await navigator.share({ title: "WINOW", url: link }); } catch { /* closed */ } }
    else { await navigator.clipboard.writeText(link); setMsg("Link copied."); }
  }
  return (
    <div className="share-box">
      <h2 className="group-head">Show it to friends</h2>
      <p className="muted small">A no-login link with a copy of your cellar. Friends can tap and try everything, but nothing reaches your data and Claude is off. Prices you paid, where you bought and who you drank with are left out. Update the copy after adding bottles.</p>
      <div className="actions">
        <button onClick={update} disabled={busy}>{busy ? `Copying photos… ${done}/${wines.length}` : "Update the share copy"}</button>
        <button className="secondary" onClick={send}>Send the link</button>
      </div>
      <p className="small share-link">{link}</p>
      {msg && <p className="muted small">{msg}</p>}
    </div>
  );
}
