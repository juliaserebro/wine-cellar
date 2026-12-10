import type { Wine } from "./types";
import { wineTitle } from "./types";
import { Photo, Stars } from "./ui";
import { SwipeRow } from "./swipe";

export function LogView({ wines, open }: { wines: Wine[]; open: (w: Wine) => void }) {
  const log = wines
    .filter((w) => w.status === "drunk" || w.status === "tasted")
    .sort((a, b) => (b.consumed_date ?? "").localeCompare(a.consumed_date ?? ""));
  return (
    <section>
      <h1>Log</h1>
      {log.length === 0 && <p className="muted">Bottles you drink and wines you taste elsewhere show up here.</p>}
      {log.map((w) => (
        <SwipeRow key={w.id} wine={w}>
        <button className="wine-row" onClick={() => open(w)}>
          <Photo path={w.stock_photo_path || w.photo_path} className="thumb" />
          <div className="wine-row-text">
            <div className="wine-title">{wineTitle(w)} {w.vintage ?? ""}</div>
            <Stars value={w.rating} />
            <div className="muted small">
              {w.status === "tasted" ? "Tasted" : "Drank"} {w.consumed_date ?? ""}{w.consumed_where ? ` · ${w.consumed_where}` : ""}
            </div>
            {w.note && <div className="small">{w.note}</div>}
          </div>
        </button>
        </SwipeRow>
      ))}
    </section>
  );
}
