import type { Wine } from "./types";
import { StageLegend, WineRow } from "./ui";
import { byUrgency, drinkByText, HOME_STAGES, STAGE_INFO, stageOf } from "./windows";

export function Home({ wines, open, onLoadSamples }: { wines: Wine[]; open: (w: Wine) => void; onLoadSamples?: () => void }) {
  const inFridge = wines.filter((w) => w.status === "short_term" || w.status === "long_term");
  const urgent = inFridge
    .filter((w) => HOME_STAGES.includes(stageOf(w)))
    .sort(byUrgency);
  const needsInfo = inFridge.filter((w) => stageOf(w) === "unknown");

  if (inFridge.length === 0) {
    return (
      <section>
        <h1>Drink soon</h1>
        <p className="calm">Your fridges are empty. Tap + to add your first bottles.</p>
        {onLoadSamples && <button className="secondary" onClick={onLoadSamples}>Load the 5 sample bottles</button>}
      </section>
    );
  }

  return (
    <section>
      <h1>Drink soon</h1>
      <p className="subtitle">Bottles to open before they fade, numbered from the one to open first.</p>
      {urgent.length === 0 ? (
        <p className="calm">Nothing urgent. All {inFridge.length} bottles have time left.</p>
      ) : (
        HOME_STAGES.map((stage) => {
          const list = urgent.filter((w) => stageOf(w) === stage);
          if (!list.length) return null;
          return (
            <div key={stage} className="group">
              <h2>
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
          <h2><span className="dot" style={{ background: STAGE_INFO.unknown.color }} />Needs info <span className="count">{needsInfo.length}</span></h2>
          <p className="muted small">No drinking window yet, usually because the vintage is missing. Tap to fill it in.</p>
          {needsInfo.map((w) => <WineRow key={w.id} wine={w} onOpen={() => open(w)} />)}
        </div>
      )}
      <StageLegend />
      <p className="muted small footnote">{inFridge.length} bottles in your fridges. Windows are estimates unless you set them.</p>
    </section>
  );
}
