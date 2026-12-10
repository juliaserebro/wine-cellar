import { useState } from "react";
import type { Color, Level, Status, Wine } from "./types";
import { COLOR_LABEL, LEVEL_INFO, LEVEL_ORDER, SHOW_LEVELS } from "./types";
import { StageLegend, WineRow } from "./ui";
import { byUrgency, STAGE_INFO, stageOf, type Stage } from "./windows";

export function Cellar({ wines, open }: { wines: Wine[]; open: (w: Wine) => void }) {
  const [fridge, setFridge] = useState<"all" | Status>("all");
  const [color, setColor] = useState<"all" | Color>("all");
  const [region, setRegion] = useState("all");
  const [stage, setStage] = useState<"all" | Stage>("all");
  const [level, setLevel] = useState<"all" | Level>("all");

  const inFridge = wines.filter((w) => w.status === "short_term" || w.status === "long_term");
  const regions = [...new Set(inFridge.map((w) => w.region || w.country).filter(Boolean) as string[])].sort();
  const list = inFridge
    .filter((w) => fridge === "all" || w.status === fridge)
    .filter((w) => color === "all" || w.color === color)
    .filter((w) => region === "all" || (w.region || w.country) === region)
    .filter((w) => stage === "all" || stageOf(w) === stage)
    .filter((w) => level === "all" || w.level === level)
    .sort(byUrgency);

  const short = inFridge.filter((w) => w.status === "short_term").length;

  return (
    <section>
      <h1>Cellar</h1>
      <p className="subtitle">Your wine, in two fridges.</p>
      <div className="segmented">
        {(["all", "short_term", "long_term"] as const).map((f) => (
          <button key={f} className={fridge === f ? "on" : ""} onClick={() => setFridge(f)}>
            {f === "all" ? `All ${inFridge.length}` : f === "short_term" ? `Short-term ${short}` : `Long-term ${inFridge.length - short}`}
          </button>
        ))}
      </div>
      <div className="filters">
        <select value={color} onChange={(e) => setColor(e.target.value as "all" | Color)}>
          <option value="all">Any color</option>
          {Object.entries(COLOR_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="all">Any region</option>
          {regions.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={stage} onChange={(e) => setStage(e.target.value as "all" | Stage)}>
          <option value="all">Any window</option>
          {(Object.keys(STAGE_INFO) as Stage[]).map((s) => <option key={s} value={s}>{STAGE_INFO[s].label}</option>)}
        </select>
        {SHOW_LEVELS && <select value={level} onChange={(e) => setLevel(e.target.value as "all" | Level)}>
          <option value="all">Any level</option>
          {LEVEL_ORDER.map((l) => <option key={l} value={l}>{LEVEL_INFO[l].icon} {LEVEL_INFO[l].label}</option>)}
        </select>}
      </div>
      {list.length === 0 ? <p className="muted">No bottles match.</p> : list.map((w) => <WineRow key={w.id} wine={w} onOpen={() => open(w)} />)}
      <StageLegend />
    </section>
  );
}
