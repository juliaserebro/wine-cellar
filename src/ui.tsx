import { useEffect, useState } from "react";
import type { Wine } from "./types";
import { COLOR_LABEL, wineTitle } from "./types";
import { photoUrl } from "./data";
import { STAGE_INFO, stageOf, windowText } from "./windows";

export function StageBadge({ wine }: { wine: Wine }) {
  const s = STAGE_INFO[stageOf(wine)];
  return <span className="badge" style={{ background: s.color }}>{s.label}</span>;
}

export function Photo({ path, className }: { path: string | null; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    if (path) photoUrl(path).then((u) => live && setSrc(u));
    else setSrc(null);
    return () => { live = false; };
  }, [path]);
  if (!src) return <div className={`photo placeholder ${className ?? ""}`}>🍷</div>;
  return <img className={`photo ${className ?? ""}`} src={src} alt="" loading="lazy" />;
}

export function WineRow({ wine, onOpen, extra }: { wine: Wine; onOpen: () => void; extra?: React.ReactNode }) {
  const s = STAGE_INFO[stageOf(wine)];
  return (
    <button className="wine-row" onClick={onOpen} style={{ borderLeftColor: s.color }}>
      <Photo path={wine.photo_path} className="thumb" />
      <div className="wine-row-text">
        <div className="wine-title">{wineTitle(wine)}</div>
        <div className="muted">
          {[wine.vintage ?? "NV?", wine.color ? COLOR_LABEL[wine.color] : null, wine.region || wine.country].filter(Boolean).join(" · ")}
        </div>
        <div className="muted small">{windowText(wine)}</div>
        {extra}
      </div>
      {wine.status === "short_term" || wine.status === "long_term" ? <StageBadge wine={wine} /> : null}
    </button>
  );
}

export function Stars({ value, onChange }: { value: number | null; onChange?: (n: number) => void }) {
  return (
    <span className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={!onChange} onClick={() => onChange?.(n)} className={value && n <= value ? "on" : ""}>
          ★
        </button>
      ))}
    </span>
  );
}
