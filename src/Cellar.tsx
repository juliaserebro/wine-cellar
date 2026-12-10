import { useState } from "react";
import type { Color, Level, Status, Wine } from "./types";
import { COLOR_LABEL, LEVEL_INFO, LEVEL_ORDER, PRICE_TIER_LABEL, SHOW_LEVELS } from "./types";
import { regionLabel } from "./flags";
import { StageLegend, WineRow } from "./ui";
import { Wordmark } from "./brand";
import { byUrgency, STAGE_INFO, stageOf, type Stage } from "./windows";

export function Cellar({ wines, open }: { wines: Wine[]; open: (w: Wine) => void }) {
  const [fridge, setFridge] = useState<"all" | Status>("all");
  const [color, setColor] = useState<"all" | Color>("all");
  const [region, setRegion] = useState("all");
  const [stage, setStage] = useState<"all" | Stage>("all");
  const [level, setLevel] = useState<"all" | Level>("all");
  const [price, setPrice] = useState<"all" | number>("all");
  const [query, setQuery] = useState("");

  const inFridge = wines.filter((w) => w.status === "short_term" || w.status === "long_term");
  const regions = [...new Set(inFridge.map(regionLabel).filter(Boolean))].sort();
  // Each filter as a test, so a dropdown can count its options while the other filters stay applied.
  const q = query.trim().toLowerCase();
  const tests = {
    fridge: (w: Wine) => fridge === "all" || w.status === fridge,
    search: (w: Wine) => !q || [w.producer, w.wine_name, w.vintage, w.region, w.appellation, w.country, ...w.grapes]
      .filter(Boolean).join(" ").toLowerCase().includes(q),
    color: (w: Wine) => color === "all" || w.color === color,
    region: (w: Wine) => region === "all" || regionLabel(w) === region,
    stage: (w: Wine) => stage === "all" || stageOf(w) === stage,
    level: (w: Wine) => level === "all" || w.level === level,
    price: (w: Wine) => price === "all" || w.price_tier === price,
  };
  type Key = keyof typeof tests;
  const passing = (skip?: Key) => inFridge.filter((w) => (Object.keys(tests) as Key[]).every((k) => k === skip || tests[k](w)));
  const count = (skip: Key, ok: (w: Wine) => boolean) => passing(skip).filter(ok).length;
  const list = passing().sort(byUrgency);
  const filtered = list.length !== inFridge.filter(tests.fridge).length;

  const short = inFridge.filter((w) => w.status === "short_term").length;

  return (
    <section>
      <Wordmark id="wm-cellar" />
      <h1>Cellar</h1>
      <p className="subtitle">Your wine, in two fridges.</p>
      <div className="segmented">
        {(["all", "short_term", "long_term"] as const).map((f) => (
          <button key={f} className={fridge === f ? "on" : ""} onClick={() => setFridge(f)}>
            {f === "all" ? `All ${inFridge.length}` : f === "short_term" ? `Short-term ${short}` : `Long-term ${inFridge.length - short}`}
          </button>
        ))}
      </div>
      <input className="search" type="search" placeholder="Search name, grape, region or year" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="filters">
        <select value={color} onChange={(e) => setColor(e.target.value as "all" | Color)}>
          <option value="all">Any color</option>
          {Object.entries(COLOR_LABEL).map(([v, l]) => <option key={v} value={v}>{l} ({count("color", (w) => w.color === v)})</option>)}
        </select>
        <select value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="all">Any region</option>
          {regions.map((r) => <option key={r} value={r}>{r} ({count("region", (w) => regionLabel(w) === r)})</option>)}
        </select>
        <select value={stage} onChange={(e) => setStage(e.target.value as "all" | Stage)}>
          <option value="all">Any stage</option>
          {(Object.keys(STAGE_INFO) as Stage[]).map((s) => <option key={s} value={s}>{STAGE_INFO[s].label} ({count("stage", (w) => stageOf(w) === s)})</option>)}
        </select>
        {SHOW_LEVELS && <select value={level} onChange={(e) => setLevel(e.target.value as "all" | Level)}>
          <option value="all">Any level</option>
          {LEVEL_ORDER.map((l) => <option key={l} value={l}>{LEVEL_INFO[l].label} ({count("level", (w) => w.level === l)})</option>)}
        </select>}
        <select value={price} onChange={(e) => setPrice(e.target.value === "all" ? "all" : Number(e.target.value))}>
          <option value="all">Any price</option>
          {[1, 2, 3, 4].map((t) => <option key={t} value={t}>{"$".repeat(t)} {PRICE_TIER_LABEL[t]} ({count("price", (w) => w.price_tier === t)})</option>)}
        </select>
      </div>
      {filtered && <p className="result-count">{list.length} bottle{list.length === 1 ? "" : "s"} match{list.length === 1 ? "es" : ""}</p>}
      {list.length === 0 ? <p className="muted">No bottles match.</p> : list.map((w) => <WineRow key={w.id} wine={w} onOpen={() => open(w)} />)}
      <StageLegend />
    </section>
  );
}
