import { useState } from "react";
import type { Wine } from "./types";
import { wineTitle } from "./types";
import { Photo } from "./ui";
import { LevelBadge, StageLegend, WineRow } from "./ui";
import { serveTips } from "./serve";
import { byUrgency, drinkByText, HOME_STAGES, STAGE_INFO, stageOf } from "./windows";

export function Home({ wines, open, onLoadSamples }: { wines: Wine[]; open: (w: Wine) => void; onLoadSamples?: () => void }) {
  const inFridge = wines.filter((w) => w.status === "short_term" || w.status === "long_term");
  const urgent = inFridge
    .filter((w) => HOME_STAGES.includes(stageOf(w)))
    .sort(byUrgency);
  const needsInfo = inFridge.filter((w) => stageOf(w) === "unknown");
  // "Another" steps through the list for the next-bottle card.
  const [pick, setPick] = useState(0);
  const next = urgent.length ? urgent[pick % urgent.length] : null;

  if (inFridge.length === 0) {
    return (
      <section>
        <h1>Now</h1>
        <p className="calm">Your fridges are empty. Tap + to add your first bottles.</p>
        {onLoadSamples && <button className="secondary" onClick={onLoadSamples}>Load the 5 sample bottles</button>}
      </section>
    );
  }

  return (
    <section>
      <h1>Now</h1>
      <p className="subtitle">{urgent.length ? `${urgent.length} bottle${urgent.length === 1 ? "" : "s"} to open before they fade, numbered from the one to open first.` : "Bottles to open before they fade."}</p>
      {next && (
        <div className="next">
          <Photo path={next.stock_photo_path || next.photo_path} className="next-photo" />
          <div className="next-text">
            <div className="kicker">{pick % urgent.length === 0 ? "Your next bottle" : `Option ${(pick % urgent.length) + 1} of ${urgent.length}`}</div>
            <div className="next-title">{wineTitle(next)}{next.vintage ? ` ${next.vintage}` : ""}</div>
            <div className="muted small">{drinkByText(next)}</div>
            <LevelBadge wine={next} />
            {serveTips(next)[0] && <div className="serve-line">Serve: {serveTips(next)[0].text.split(". ")[0].toLowerCase()}.</div>}
            <div className="next-actions">
              <button onClick={() => open(next)}>Open it</button>
              {urgent.length > 1 && <button className="secondary" onClick={() => setPick((n) => n + 1)}>Another</button>}
            </div>
          </div>
        </div>
      )}
      {urgent.length === 0 ? (
        <p className="calm">Nothing urgent. All {inFridge.length} bottles have time left.</p>
      ) : (
        HOME_STAGES.map((stage) => {
          const list = urgent.filter((w) => stageOf(w) === stage);
          if (!list.length) return null;
          return (
            <div key={stage} className="group">
              <h2 className="group-head" style={{ color: STAGE_INFO[stage].color }}>
                <span className="dot" style={{ background: STAGE_INFO[stage].color }} />
                {STAGE_INFO[stage].label} <span className="count">{list.length}</span>
              </h2>
              {list.map((w) => (
                <WineRow key={w.id} wine={w} onOpen={() => open(w)}
                  extra={<div className="drink-by"><span className="rank">{urgent.indexOf(w) + 1}</span>{drinkByText(w)}</div>} />
              ))}
            </div>
          );
        })
      )}
      {needsInfo.length > 0 && (
        <div className="group">
          <h2 className="group-head"><span className="dot" style={{ background: STAGE_INFO.unknown.color }} />Needs info <span className="count">{needsInfo.length}</span></h2>
          <p className="muted small">No drinking window yet, usually because the vintage is missing. Tap to fill it in.</p>
          {needsInfo.map((w) => <WineRow key={w.id} wine={w} onOpen={() => open(w)} />)}
        </div>
      )}
      <StageLegend />
      <p className="muted small footnote">{inFridge.length} bottles in your fridges. Windows are estimates unless you set them.</p>
    </section>
  );
}
