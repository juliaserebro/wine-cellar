import { useEffect, useState } from "react";
import type { Wine } from "./types";
import { COLOR_LABEL, dollars, LEVEL_INFO, SHOW_LEVELS, wineTitle } from "./types";
import { photoUrl } from "./data";
import { STAGE_INFO, STAGE_ORDER, stageOf, windowLines } from "./windows";
import { LevelMark } from "./brand";
import { place } from "./flags";
import { SwipeRow } from "./swipe";
import { VerdictBadge } from "./rate";

export function StageBadge({ wine }: { wine: Wine }) {
  const s = STAGE_INFO[stageOf(wine)];
  return <span className="badge" style={{ background: s.tint, color: s.text ?? s.color }}>{s.label}</span>;
}

/** Level (how it is regarded) in bold with its drawn mark, then the $ price range, quieter. */
export function LevelBadge({ wine }: { wine: Pick<Wine, "level" | "price_tier"> }) {
  const level = SHOW_LEVELS ? wine.level : null;
  if (!level && !wine.price_tier) return null;
  return (
    <span className="level">
      {level && <span className={`level-name level-${level}`}><LevelMark level={level} />{LEVEL_INFO[level].label}</span>}
      {level && wine.price_tier ? <span className="dot-sep">·</span> : null}
      {wine.price_tier ? <span className="dollars">{dollars(wine.price_tier)}</span> : null}
    </span>
  );
}

export function Photo({ path, className }: { path: string | null; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    if (path) photoUrl(path).then((u) => live && setSrc(u));
    else setSrc(null);
    return () => { live = false; };
  }, [path]);
  if (!src)
    return (
      <div className={`photo placeholder ${className ?? ""}`}>
        <svg viewBox="0 0 24 48" width="40%" height="60%" fill="currentColor" aria-hidden>
          <path d="M9 1h6v11c0 2 4 4 4 9v24a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V21c0-5 4-7 4-9z" />
        </svg>
      </div>
    );
  return <img className={`photo ${className ?? ""}`} src={src} alt="" loading="lazy" />;
}

/** A bottle: what it is on the left; its stage, window and best years on the right. */
export function WineRow({ wine, onOpen, extra }: { wine: Wine; onOpen: () => void; extra?: React.ReactNode }) {
  const inFridge = wine.status === "short_term" || wine.status === "long_term";
  const lines = windowLines(wine);
  return (
    <SwipeRow wine={wine}>
    <button className="wine-row" onClick={onOpen}>
      <Photo path={wine.stock_photo_path || wine.photo_path} className="thumb" />
      <div className="wine-row-text">
        <div className="wine-title">{wineTitle(wine)}</div>
        <div className="meta">
          {[wine.vintage ?? "Vintage?", wine.color ? COLOR_LABEL[wine.color] : null, place(wine)].filter(Boolean).join(" · ")}
        </div>
        <LevelBadge wine={wine} />
        {extra}
      </div>
      {!inFridge && (
        <div className="row-side">
          <VerdictBadge verdict={wine.verdict} />
          <div className="yr">{wine.status === "tasted" ? "Tasted" : "Drank"}</div>
          {wine.consumed_date && <div className="yr2">{new Date(wine.consumed_date + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</div>}
        </div>
      )}
      {inFridge && (
        <div className="row-side">
          <StageBadge wine={wine} />
          {lines && <div className="yr">{lines.window}</div>}
          {lines?.best && <div className="yr2">{lines.best}</div>}
        </div>
      )}
    </button>
    </SwipeRow>
  );
}

/** Explains what each window stage means, in drinking order. */
export function StageLegend() {
  return (
    <details className="legend">
      <summary>What do the stages mean?</summary>
      {STAGE_ORDER.map((s) => (
        <p key={s}>
          <span className="badge" style={{ background: STAGE_INFO[s].tint, color: STAGE_INFO[s].text ?? STAGE_INFO[s].color }}>{STAGE_INFO[s].label}</span> {STAGE_INFO[s].meaning}
        </p>
      ))}
    </details>
  );
}
