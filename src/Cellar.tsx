import { useState } from "react";
import type { Color, Level, Status, Verdict, Wine } from "./types";
import { COLOR_LABEL, LEVEL_INFO, LEVEL_ORDER, PRICE_TIER_LABEL, SHOW_LEVELS, VERDICT_INFO, VERDICT_ORDER } from "./types";
import { flag } from "./flags";
import { StageLegend, WineRow } from "./ui";
import { byUrgency, STAGE_INFO, stageOf, type Stage } from "./windows";

export function Cellar({ wines, open }: { wines: Wine[]; open: (w: Wine) => void }) {
  const [fridge, setFridge] = useState<"all" | "archive" | Status>("all");
  const [verdict, setVerdict] = useState<"all" | Verdict>("all");
  const [color, setColor] = useState<"all" | Color>("all");
  const [country, setCountry] = useState("all");
  const [region, setRegion] = useState("all");
  const [stage, setStage] = useState<"all" | Stage>("all");
  const [level, setLevel] = useState<"all" | Level>("all");
  const [price, setPrice] = useState<"all" | number>("all");
  const [query, setQuery] = useState("");

  const archived = wines.filter((w) => w.status === "drunk" || w.status === "tasted");
  const archive = fridge === "archive";
  const inFridge = archive ? archived : wines.filter((w) => w.status === "short_term" || w.status === "long_term");
  const countries = [...new Set(inFridge.map((w) => w.country).filter((c): c is string => !!c))].sort();
  // Regions only appear once a country is picked, so you never need to know which region a wine is from.
  const regions = country === "all" ? [] : [...new Set(inFridge.filter((w) => w.country === country).map((w) => w.region).filter((r): r is string => !!r))].sort();
  // Each filter as a test, so a dropdown can count its options while the other filters stay applied.
  const q = query.trim().toLowerCase();
  const tests = {
    fridge: (w: Wine) => fridge === "all" || archive || w.status === fridge,
    verdict: (w: Wine) => !archive || verdict === "all" || w.verdict === verdict,
    search: (w: Wine) => !q || [w.producer, w.wine_name, w.vintage, w.region, w.appellation, w.country, ...w.grapes, w.consumed_where, w.note, ...(w.words ?? [])]
      .filter(Boolean).join(" ").toLowerCase().includes(q),
    color: (w: Wine) => color === "all" || w.color === color,
    country: (w: Wine) => country === "all" || w.country === country,
    region: (w: Wine) => country === "all" || region === "all" || w.region === region,
    stage: (w: Wine) => archive || stage === "all" || stageOf(w) === stage,
    level: (w: Wine) => level === "all" || w.level === level,
    price: (w: Wine) => price === "all" || w.price_tier === price,
  };
  type Key = keyof typeof tests;
  const passing = (skip?: Key) => inFridge.filter((w) => (Object.keys(tests) as Key[]).every((k) => k === skip || tests[k](w)));
  const count = (skip: Key, ok: (w: Wine) => boolean) => passing(skip).filter(ok).length;
  const list = archive
    ? passing().sort((a, b) => (b.consumed_date ?? "").localeCompare(a.consumed_date ?? ""))
    : passing().sort(byUrgency);
  const filtered = list.length !== inFridge.filter(tests.fridge).length;

  const fridgeWines = wines.filter((w) => w.status === "short_term" || w.status === "long_term");
  const short = fridgeWines.filter((w) => w.status === "short_term").length;

  return (
    <section>
      <h1>Cellar</h1>
      <p className="subtitle">{archive ? "Every bottle you drank and wine you tasted, newest first." : "Your wine, in two fridges."}</p>
      <div className="segmented">
        {(["all", "short_term", "long_term", "archive"] as const).map((f) => (
          <button key={f} className={fridge === f ? "on" : ""} onClick={() => setFridge(f)}>
            {f === "all" ? `All ${fridgeWines.length}` : f === "short_term" ? `Short ${short}` : f === "long_term" ? `Long ${fridgeWines.length - short}` : `Archive ${archived.length}`}
          </button>
        ))}
      </div>
      <input className="search" type="search" placeholder={archive ? "Search name, grape, region, year or place" : "Search name, grape, region or year"} value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="filters">
        {archive && <select value={verdict} onChange={(e) => setVerdict(e.target.value as "all" | Verdict)}>
          <option value="all">Any verdict</option>
          {VERDICT_ORDER.map((v) => <option key={v} value={v}>{VERDICT_INFO[v].label} ({count("verdict", (w) => w.verdict === v)})</option>)}
        </select>}
        <select value={color} onChange={(e) => setColor(e.target.value as "all" | Color)}>
          <option value="all">Any color</option>
          {Object.entries(COLOR_LABEL).map(([v, l]) => <option key={v} value={v}>{l} ({count("color", (w) => w.color === v)})</option>)}
        </select>
        <select value={country} onChange={(e) => { setCountry(e.target.value); setRegion("all"); }}>
          <option value="all">Any country</option>
          {countries.map((c) => <option key={c} value={c}>{flag(c)} {c} ({count("country", (w) => w.country === c)})</option>)}
        </select>
        {regions.length > 1 && <select value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="all">Any region</option>
          {regions.map((r) => <option key={r} value={r}>{r} ({count("region", (w) => w.region === r)})</option>)}
        </select>}
        {!archive && <select value={stage} onChange={(e) => setStage(e.target.value as "all" | Stage)}>
          <option value="all">Any stage</option>
          {(Object.keys(STAGE_INFO) as Stage[]).map((s) => <option key={s} value={s}>{STAGE_INFO[s].label} ({count("stage", (w) => stageOf(w) === s)})</option>)}
        </select>}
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
      {list.length === 0
        ? <p className="muted">{archive && archived.length === 0 ? "Bottles you drink and wines you taste somewhere else land here, with how they felt." : "No bottles match."}</p>
        : list.map((w) => <WineRow key={w.id} wine={w} onOpen={() => open(w)} />)}
      {!archive && <StageLegend />}
    </section>
  );
}
